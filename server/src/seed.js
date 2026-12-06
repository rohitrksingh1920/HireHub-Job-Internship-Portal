// Fills the TEST database with demo data (run it with: npm run seed).
// It deletes all existing data first, so it ONLY works on the database named in MONGO_TEST_URI (hirehub_test).
import { fileURLToPath } from "url";
import "dotenv/config";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import {
  getTestDatabaseUri,
  assertConnectedToTestDatabase,
} from "./config/testDatabase.js";
import User from "./models/User.js";
import CandidateProfile from "./models/CandidateProfile.js";
import Company from "./models/Company.js";
import Job from "./models/Job.js";
import Application from "./models/Application.js";
import Notification from "./models/Notification.js";
import { RESUME_DIR } from "./middleware/upload.js";

const PASSWORD = "Password123";

// Date that is a number of days from now
function daysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

// Builds the text of a small one-page PDF with the person's name on it
function makePdfText(name) {
  const pageText = `BT /F1 24 Tf 72 720 Td (${name} - Resume) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${pageText.length} >>\nstream\n${pageText}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }

  // The xref table tells the PDF reader where each object starts
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += String(offset).padStart(10, "0") + " 00000 n \n";
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return pdf;
}

// Saves a sample resume PDF with a random file name and returns that file name
function saveSampleResume(name) {
  const fileName = crypto.randomBytes(16).toString("hex") + ".pdf";
  fs.writeFileSync(path.join(RESUME_DIR, fileName), makePdfText(name));
  return fileName;
}

// ---------- Demo data ----------

const candidateData = [
  {
    name: "Aarav Sharma",
    email: "aarav@hirehub.dev",
    headline: "Frontend Developer",
    skills: ["React", "JavaScript", "Tailwind CSS", "TypeScript"],
    location: "Bengaluru",
  },
  {
    name: "Meera Iyer",
    email: "meera@hirehub.dev",
    headline: "UI/UX Designer",
    skills: ["Figma", "UX Research", "Design Systems"],
    location: "Mumbai",
  },
  {
    name: "Rohan Gupta",
    email: "rohan@hirehub.dev",
    headline: "Backend Developer",
    skills: ["Node.js", "MongoDB", "Express", "REST"],
    location: "Pune",
  },
  {
    name: "Sara Khan",
    email: "sara@hirehub.dev",
    headline: "Data Analyst Intern",
    skills: ["Python", "SQL", "Excel"],
    location: "Delhi",
  },
];

const companyData = [
  {
    name: "Nimbus Labs",
    email: "recruiter@hirehub.dev",
    recruiterName: "Recruiter Riya",
    industry: "SaaS",
    location: "Bengaluru",
    verificationStatus: "verified",
    description:
      "Nimbus Labs builds cloud tooling for fast-moving engineering teams.",
  },
  {
    name: "PixelForge Studio",
    email: "studio@hirehub.dev",
    recruiterName: "Recruiter Dev",
    industry: "Design",
    location: "Mumbai",
    verificationStatus: "verified",
    description: "A product design studio crafting interfaces for startups.",
  },
  {
    name: "DataBridge",
    email: "data@hirehub.dev",
    recruiterName: "Recruiter Anya",
    industry: "Analytics",
    location: "Remote",
    verificationStatus: "pending",
    description: "DataBridge turns raw data into decisions.",
  },
];

// company = position in companyData above, deadlineDays = days from now
const jobData = [
  {
    company: 0,
    title: "Frontend Developer",
    type: "Full-time",
    workMode: "Hybrid",
    location: "Bengaluru",
    salaryMin: 80000,
    salaryMax: 140000,
    salaryNote: "per month",
    skills: ["React", "TypeScript", "Tailwind CSS"],
    experienceMin: 1,
    eligibility: "B.Tech/BCA or equivalent",
    deadlineDays: 30,
    description:
      "Build and ship customer-facing dashboards with React and TypeScript. You will work closely with design and backend teams.",
  },
  {
    company: 0,
    title: "Backend Engineer",
    type: "Full-time",
    workMode: "Remote",
    location: "Remote",
    salaryMin: 90000,
    salaryMax: 160000,
    salaryNote: "per month",
    skills: ["Node.js", "MongoDB", "Express"],
    experienceMin: 2,
    eligibility: "Any graduate with strong fundamentals",
    deadlineDays: 25,
    description:
      "Design REST APIs, own data models and keep services reliable.",
  },
  {
    company: 0,
    title: "Software Engineering Intern",
    type: "Internship",
    workMode: "On-site",
    location: "Bengaluru",
    salaryMin: 20000,
    salaryMax: 30000,
    salaryNote: "stipend / month",
    skills: ["JavaScript", "React"],
    experienceMin: 0,
    eligibility: "Final-year students",
    deadlineDays: 20,
    description: "Six-month paid internship with a path to a full-time offer.",
  },
  {
    company: 1,
    title: "UI/UX Designer",
    type: "Full-time",
    workMode: "On-site",
    location: "Mumbai",
    salaryMin: 60000,
    salaryMax: 100000,
    salaryNote: "per month",
    skills: ["Figma", "UX Research", "Design Systems"],
    experienceMin: 1,
    eligibility: "Design portfolio required",
    deadlineDays: 28,
    description: "Own end-to-end design for web and mobile products.",
  },
  {
    company: 1,
    title: "Product Design Intern",
    type: "Internship",
    workMode: "Remote",
    location: "Remote",
    salaryMin: 15000,
    salaryMax: 25000,
    salaryNote: "stipend / month",
    skills: ["Figma", "Prototyping"],
    experienceMin: 0,
    eligibility: "Students or recent graduates",
    deadlineDays: 15,
    description: "Support senior designers on live client work.",
  },
  {
    company: 1,
    title: "Brand Designer",
    type: "Contract",
    workMode: "Hybrid",
    location: "Mumbai",
    salaryMin: 50000,
    salaryMax: 80000,
    salaryNote: "per month",
    skills: ["Illustrator", "Branding"],
    experienceMin: 2,
    eligibility: "",
    deadlineDays: 35,
    description: "6-month contract designing brand identities.",
  },
  {
    company: 2,
    title: "Data Analyst Intern",
    type: "Internship",
    workMode: "Remote",
    location: "Remote",
    salaryMin: 12000,
    salaryMax: 20000,
    salaryNote: "stipend / month",
    skills: ["Python", "SQL", "Excel"],
    experienceMin: 0,
    eligibility: "Open to all streams",
    deadlineDays: 18,
    description: "Work on dashboards and ad-hoc analysis.",
  },
  {
    company: 2,
    title: "Part-time SQL Tutor",
    type: "Part-time",
    workMode: "Remote",
    location: "Remote",
    salaryMin: 15000,
    salaryMax: 25000,
    salaryNote: "per month",
    skills: ["SQL"],
    experienceMin: 1,
    eligibility: "",
    deadlineDays: 40,
    description: "Mentor learners through SQL exercises.",
  },
  {
    company: 0,
    title: "DevOps Engineer",
    type: "Full-time",
    workMode: "On-site",
    location: "Pune",
    salaryMin: 100000,
    salaryMax: 170000,
    salaryNote: "per month",
    skills: ["AWS", "Docker", "Kubernetes"],
    experienceMin: 3,
    eligibility: "",
    deadlineDays: 45,
    description: "Own CI/CD and infrastructure as code.",
  },
];

// candidate = position in candidateData, job = position in jobData
const applicationData = [
  {
    candidate: 0,
    job: 0,
    status: "shortlisted",
    coverLetter: "I would love to build dashboards for Nimbus Labs.",
  },
  {
    candidate: 0,
    job: 2,
    status: "applied",
    coverLetter: "Excited about this internship.",
  },
  {
    candidate: 2,
    job: 1,
    status: "interview",
    coverLetter: "Node.js is my daily driver.",
  },
  {
    candidate: 1,
    job: 3,
    status: "applied",
    coverLetter: "Please find my portfolio attached.",
  },
  { candidate: 3, job: 6, status: "rejected", coverLetter: "Keen to learn." },
];

// ---------- Seed function ----------

export async function seed() {
  // Safety: this function deletes all data, so it only runs on the test database
  assertConnectedToTestDatabase();

  await User.deleteMany({});
  await CandidateProfile.deleteMany({});
  await Company.deleteMany({});
  await Job.deleteMany({});
  await Application.deleteMany({});
  await Notification.deleteMany({});

  // Admin
  const admin = await User.create({
    name: "Site Admin",
    email: "admin@hirehub.dev",
    password: PASSWORD,
    role: "admin",
  });

  // Candidates, each with a profile and a sample resume
  const candidates = [];
  for (const data of candidateData) {
    const user = await User.create({
      name: data.name,
      email: data.email,
      password: PASSWORD,
      role: "candidate",
    });
    await CandidateProfile.create({
      user: user._id,
      headline: data.headline,
      skills: data.skills,
      location: data.location,
      phone: "+91 98765 43210",
      about: `${data.headline} passionate about building useful products.`,
      education: [
        {
          school: "National Institute of Technology",
          degree: "B.Tech",
          field: "Computer Science",
          startYear: 2021,
          endYear: 2025,
        },
      ],
      experience: [
        {
          company: "Freelance",
          title: data.headline,
          from: "2024-01",
          to: "Present",
          description: "Shipped several client projects.",
        },
      ],
      links: {
        github: "https://github.com",
        linkedin: "https://linkedin.com",
        portfolio: "",
      },
      resumeUrl: saveSampleResume(data.name),
      resumeName: `${data.name.replace(" ", "_")}_Resume.pdf`,
    });
    candidates.push(user);
  }

  // Employers, each with a company
  const companies = [];
  for (const data of companyData) {
    const user = await User.create({
      name: data.recruiterName,
      email: data.email,
      password: PASSWORD,
      role: "employer",
    });
    const company = await Company.create({
      owner: user._id,
      name: data.name,
      description: data.description,
      industry: data.industry,
      location: data.location,
      verificationStatus: data.verificationStatus,
      website: "https://example.com",
      size: "11-50",
      recruiterName: data.recruiterName,
    });
    companies.push(company);
  }

  // Jobs
  const jobsToSave = [];
  for (const data of jobData) {
    const company = companies[data.company];
    jobsToSave.push({
      company: company._id,
      postedBy: company.owner,
      title: data.title,
      type: data.type,
      workMode: data.workMode,
      location: data.location,
      salaryMin: data.salaryMin,
      salaryMax: data.salaryMax,
      salaryNote: data.salaryNote,
      skills: data.skills,
      experienceMin: data.experienceMin,
      eligibility: data.eligibility,
      deadline: daysFromNow(data.deadlineDays),
      description: data.description,
    });
  }
  const jobs = await Job.insertMany(jobsToSave);

  // Applications (they remember the resume the candidate had at that time)
  for (const data of applicationData) {
    const candidate = candidates[data.candidate];
    const profile = await CandidateProfile.findOne({ user: candidate._id });
    await Application.create({
      job: jobs[data.job]._id,
      candidate: candidate._id,
      status: data.status,
      coverLetter: data.coverLetter,
      resumeSnapshot: { file: profile.resumeUrl, name: profile.resumeName },
    });
  }

  // Two example notifications
  await Notification.create({
    user: candidates[0]._id,
    message: 'Your application for "Frontend Developer" is now shortlisted',
    link: "/candidate/applications",
  });
  await Notification.create({
    user: companies[0].owner,
    message: 'Aarav Sharma applied for "Frontend Developer"',
    link: `/employer/jobs/${jobs[0]._id}/applicants`,
  });

  return { admin, candidates, companies, jobs };
}

// ---------- Run from the command line: npm run seed ----------

const thisFile = fileURLToPath(import.meta.url);

if (process.argv[1] === thisFile) {
  try {
    // Seeding deletes existing data, so it only connects to the test database (MONGO_TEST_URI)
    await connectDB(getTestDatabaseUri());
    await seed();

    console.log("\nSeeded successfully!");
    console.log("Demo logins (password for all: Password123):");
    console.log("Admin: admin@hirehub.dev");
    console.log("Candidate: aarav@hirehub.dev");
    console.log("Employer: recruiter@hirehub.dev");
  } catch (error) {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
