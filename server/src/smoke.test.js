// End-to-end API test of the main workflow and the role checks (run it with: npm test).
//
// SAFETY: this test deletes all data first (it runs the seed), so it only runs on the
// test database named in MONGO_TEST_URI (the database name must be exactly hirehub_test).
// It never uses MONGO_URI.
import "dotenv/config";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import mongoose from "mongoose";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { getTestDatabaseUri } from "./config/testDatabase.js";
import { seed } from "./seed.js";
import User from "./models/User.js";

// The server needs a secret to sign login tokens
if (!process.env.JWT_SECRET) {
  console.error(
    "JWT_SECRET is not set. Add it to server/.env (see .env.example) and run the test again.",
  );
  process.exit(1);
}

// Connect to the test database and fill it with the demo data
await connectDB(getTestDatabaseUri());
await seed();

// Start the app on a free port, just for this test
const server = app.listen(0);
const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

// ---------- Helper functions ----------

// Sends a request to the API and returns { status, data }
async function call(method, path, options = {}) {
  const headers = {};
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (options.body) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(baseUrl + path, {
    method: method,
    headers: headers,
    body:
      options.form || (options.body ? JSON.stringify(options.body) : undefined),
  });

  let data = {};
  try {
    data = await response.json();
  } catch (error) {
    data = {};
  }
  return { status: response.status, data: data };
}

// Gets only the status code of a resume file download
async function downloadResumeStatus(fileName, token) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const response = await fetch(`${baseUrl}/profile/resume-file/${fileName}`, {
    headers,
  });
  return response.status;
}

// Logs in and returns the token
async function loginToken(email, password) {
  const result = await call("POST", "/auth/login", {
    body: { email, password },
  });
  return result.data.token;
}

// Makes a form with a resume file. A real PDF starts with "%PDF-", a fake one does not.
function makeResumeForm(isRealPdf) {
  const content = isRealPdf ? "%PDF-1.4\n%%EOF" : "not a pdf";
  const form = new FormData();
  form.append(
    "resume",
    new Blob([content], { type: "application/pdf" }),
    "cv.pdf",
  );
  return form;
}

// Runs one test group and prints "ok" when every assert passes
let testNumber = 0;
async function runTest(name, testFunction) {
  await testFunction();
  testNumber++;
  console.log(`ok ${testNumber} - ${name}`);
}

// Values that are shared between the test groups
let candidateToken;
let employerToken;
let adminToken;
let jobId;
let applicationId;
let companyId;

// ---------- Tests ----------

await runTest("register validates input and blocks admin role", async () => {
  const badEmail = await call("POST", "/auth/register", {
    body: { name: "X", email: "bad", password: "12345678", role: "candidate" },
  });
  assert.equal(badEmail.status, 400);

  const adminRole = await call("POST", "/auth/register", {
    body: {
      name: "Evil",
      email: "e@x.com",
      password: "Password1",
      role: "admin",
    },
  });
  assert.equal(adminRole.status, 400);

  const weakPassword = await call("POST", "/auth/register", {
    body: {
      name: "Weak",
      email: "w@x.com",
      password: "short",
      role: "candidate",
    },
  });
  assert.equal(weakPassword.status, 400);
});

await runTest("register + duplicate email + login", async () => {
  const registered = await call("POST", "/auth/register", {
    body: {
      name: "New Cand",
      email: "new@x.com",
      password: "Password1",
      role: "candidate",
    },
  });
  assert.equal(registered.status, 201);
  assert.ok(registered.data.token);
  assert.equal(registered.data.user.password, undefined);

  const duplicate = await call("POST", "/auth/register", {
    body: {
      name: "Dup",
      email: "NEW@x.com",
      password: "Password1",
      role: "candidate",
    },
  });
  assert.equal(duplicate.status, 409);

  const wrongPassword = await call("POST", "/auth/login", {
    body: { email: "new@x.com", password: "wrong" },
  });
  assert.equal(wrongPassword.status, 401);

  candidateToken = await loginToken("new@x.com", "Password1");
  employerToken = await loginToken("data@hirehub.dev", "Password123");
  adminToken = await loginToken("admin@hirehub.dev", "Password123");
});

await runTest("protected routes require auth and correct role", async () => {
  assert.equal((await call("GET", "/auth/me")).status, 401);
  assert.equal(
    (await call("GET", "/admin/stats", { token: candidateToken })).status,
    403,
  );
  assert.equal(
    (await call("POST", "/jobs", { token: candidateToken, body: {} })).status,
    403,
  );
  assert.equal(
    (await call("GET", "/applications/mine", { token: employerToken })).status,
    403,
  );
});

await runTest(
  "candidate cannot apply without resume; resume must be real PDF",
  async () => {
    const search = await call("GET", "/jobs?q=Data Analyst");
    jobId = search.data.jobs[0]._id;

    const noResume = await call("POST", `/jobs/${jobId}/apply`, {
      token: candidateToken,
      body: {},
    });
    assert.equal(noResume.status, 400);

    const fakePdf = await call("POST", "/profile/resume", {
      token: candidateToken,
      form: makeResumeForm(false),
    });
    assert.equal(fakePdf.status, 400);

    const realPdf = await call("POST", "/profile/resume", {
      token: candidateToken,
      form: makeResumeForm(true),
    });
    assert.equal(realPdf.status, 200);
  },
);

await runTest("candidate updates profile (validation of links)", async () => {
  const badLink = await call("PUT", "/profile", {
    token: candidateToken,
    body: { links: { github: "nope" } },
  });
  assert.equal(badLink.status, 400);

  const updated = await call("PUT", "/profile", {
    token: candidateToken,
    body: {
      headline: "Dev",
      skills: "React, Node",
      links: { github: "https://github.com/x" },
    },
  });
  assert.equal(updated.status, 200);
  assert.deepEqual(updated.data.profile.skills, ["React", "Node"]);
});

await runTest("employer company + job validation + creation", async () => {
  const mine = await call("GET", "/companies/mine", { token: employerToken });
  companyId = mine.data.company._id;

  const missingFields = await call("POST", "/jobs", {
    token: employerToken,
    body: { title: "x" },
  });
  assert.equal(missingFields.status, 400);

  const fiveDaysFromNow = new Date(
    Date.now() + 5 * 24 * 60 * 60 * 1000,
  ).toISOString();
  const created = await call("POST", "/jobs", {
    token: employerToken,
    body: {
      title: "QA Intern",
      description: "Test things",
      type: "Internship",
      location: "Remote",
      workMode: "Remote",
      deadline: fiveDaysFromNow,
      skills: "Testing, QA",
      salaryMin: 10000,
      salaryMax: 15000,
    },
  });
  assert.equal(created.status, 201);
  jobId = created.data.job._id;
});

await runTest("search & filters", async () => {
  const bySearch = (await call("GET", "/jobs?q=QA")).data;
  assert.ok(bySearch.jobs.some((job) => job._id === jobId));

  const byTypeAndMode = (
    await call("GET", "/jobs?type=Internship&workMode=Remote")
  ).data;
  assert.ok(
    byTypeAndMode.jobs.every(
      (job) => job.type === "Internship" && job.workMode === "Remote",
    ),
  );

  const bySkill = (await call("GET", "/jobs?skills=react")).data;
  assert.ok(bySkill.jobs.length > 0);

  const byExperience = (await call("GET", "/jobs?experience=0")).data;
  assert.ok(byExperience.jobs.every((job) => job.experienceMin === 0));

  const withLimit = (await call("GET", "/jobs?limit=3")).data;
  assert.equal(withLimit.jobs.length, 3);
});

await runTest("apply, duplicate prevented, detail shows status", async () => {
  const applied = await call("POST", `/jobs/${jobId}/apply`, {
    token: candidateToken,
    body: { coverLetter: "Hi" },
  });
  assert.equal(applied.status, 201);
  applicationId = applied.data.application._id;

  const again = await call("POST", `/jobs/${jobId}/apply`, {
    token: candidateToken,
    body: {},
  });
  assert.equal(again.status, 409);

  const detail = await call("GET", `/jobs/${jobId}`, { token: candidateToken });
  assert.equal(detail.data.application.status, "applied");
});

await runTest(
  "employer sees applicant + notification; other employers are blocked",
  async () => {
    const applicants = await call("GET", `/jobs/${jobId}/applications`, {
      token: employerToken,
    });
    assert.equal(applicants.data.applications.length, 1);

    // A different employer must not see or change this job
    const otherEmployerToken = await loginToken(
      "recruiter@hirehub.dev",
      "Password123",
    );
    assert.equal(
      (
        await call("GET", `/jobs/${jobId}/applications`, {
          token: otherEmployerToken,
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await call("PATCH", `/applications/${applicationId}/status`, {
          token: otherEmployerToken,
          body: { status: "rejected" },
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await call("PUT", `/jobs/${jobId}`, {
          token: otherEmployerToken,
          body: {},
        })
      ).status,
      403,
    );

    const notifications = await call("GET", "/notifications", {
      token: employerToken,
    });
    assert.ok(
      notifications.data.notifications.some((item) =>
        item.message.includes("applied"),
      ),
    );
  },
);

await runTest(
  "status change notifies candidate; notes private to recruiter",
  async () => {
    const badStatus = await call(
      "PATCH",
      `/applications/${applicationId}/status`,
      { token: employerToken, body: { status: "bogus" } },
    );
    assert.equal(badStatus.status, 400);

    const shortlisted = await call(
      "PATCH",
      `/applications/${applicationId}/status`,
      { token: employerToken, body: { status: "shortlisted" } },
    );
    assert.equal(shortlisted.status, 200);

    const note = await call("POST", `/applications/${applicationId}/notes`, {
      token: employerToken,
      body: { text: "Strong" },
    });
    assert.equal(note.status, 201);

    const candidateNotifications = await call("GET", "/notifications", {
      token: candidateToken,
    });
    assert.ok(
      candidateNotifications.data.notifications[0].message.includes(
        "shortlisted",
      ),
    );
    assert.equal(candidateNotifications.data.unread, 1);

    // The candidate must not see the recruiter's notes, the employer must
    const candidateView = await call("GET", `/applications/${applicationId}`, {
      token: candidateToken,
    });
    assert.equal(candidateView.data.application.notes, undefined);
    const employerView = await call("GET", `/applications/${applicationId}`, {
      token: employerToken,
    });
    assert.equal(employerView.data.application.notes.length, 1);

    const interview = await call(
      "PATCH",
      `/applications/${applicationId}/status`,
      { token: employerToken, body: { status: "interview" } },
    );
    assert.equal(interview.status, 200);
  },
);

await runTest("resume file access is restricted", async () => {
  const profile = (await call("GET", "/profile", { token: candidateToken }))
    .data.profile;
  const fileName = profile.resumeUrl;

  // The owner and the employer who received the application can open it
  assert.equal(await downloadResumeStatus(fileName, candidateToken), 200);
  assert.equal(await downloadResumeStatus(fileName, employerToken), 200);

  // Another employer and a visitor without login can not
  const otherEmployerToken = await loginToken(
    "recruiter@hirehub.dev",
    "Password123",
  );
  assert.equal(await downloadResumeStatus(fileName, otherEmployerToken), 403);
  assert.equal(await downloadResumeStatus(fileName, undefined), 401);
});

await runTest("report listing + admin moderation + verification", async () => {
  const report = await call("POST", `/jobs/${jobId}/report`, {
    token: candidateToken,
    body: { reason: "Spam" },
  });
  assert.equal(report.status, 201);

  const reportAgain = await call("POST", `/jobs/${jobId}/report`, {
    token: candidateToken,
    body: { reason: "Spam" },
  });
  assert.equal(reportAgain.status, 409);

  const reported = await call("GET", "/admin/reported-jobs", {
    token: adminToken,
  });
  assert.equal(reported.data.jobs.length, 1);

  const verified = await call(
    "PATCH",
    `/admin/companies/${companyId}/verification`,
    { token: adminToken, body: { status: "verified" } },
  );
  assert.equal(verified.data.company.verificationStatus, "verified");

  const removed = await call("PATCH", `/admin/jobs/${jobId}/remove`, {
    token: adminToken,
  });
  assert.equal(removed.status, 200);

  // A removed job can not be opened any more
  assert.equal((await call("GET", `/jobs/${jobId}`)).status, 404);
});

await runTest(
  "suspended users cannot log in; password reset flow",
  async () => {
    const found = await call("GET", "/admin/users?q=new@x.com", {
      token: adminToken,
    });
    const userId = found.data.users[0]._id;

    // Suspend the user: login is blocked. Then activate again.
    await call("PATCH", `/admin/users/${userId}/status`, {
      token: adminToken,
      body: { status: "suspended" },
    });
    const blockedLogin = await call("POST", "/auth/login", {
      body: { email: "new@x.com", password: "Password1" },
    });
    assert.equal(blockedLogin.status, 403);
    await call("PATCH", `/admin/users/${userId}/status`, {
      token: adminToken,
      body: { status: "active" },
    });

    // The reset token must never be sent in the API response
    const forgot = await call("POST", "/auth/forgot-password", {
      body: { email: "new@x.com" },
    });
    assert.deepEqual(Object.keys(forgot.data), ["message"]);

    // The real token is only printed in the server console, so the test saves a token it knows
    // directly in the database (as a SHA-256 hash, the same way the real route stores it)
    const knownToken = "a".repeat(48);
    const knownTokenHash = crypto
      .createHash("sha256")
      .update(knownToken)
      .digest("hex");
    await User.updateOne(
      { email: "new@x.com" },
      {
        resetToken: knownTokenHash,
        resetExpires: new Date(Date.now() + 60 * 1000),
      },
    );

    const reset = await call("POST", `/auth/reset-password/${knownToken}`, {
      body: { password: "NewPass123" },
    });
    assert.equal(reset.status, 200);

    // A reset link works only once
    const resetAgain = await call(
      "POST",
      `/auth/reset-password/${knownToken}`,
      { body: { password: "NewPass456" } },
    );
    assert.equal(resetAgain.status, 400);

    const newLogin = await call("POST", "/auth/login", {
      body: { email: "new@x.com", password: "NewPass123" },
    });
    assert.equal(newLogin.status, 200);
  },
);

console.log(`\nAll ${testNumber} API test groups passed`);
server.close();
await mongoose.disconnect();
