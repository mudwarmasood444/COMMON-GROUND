/**
 * © 2026 Shaik Mudwar Masood — COMMONGROUND
 * DEMO / SAMPLE DATA ONLY. Used for the "Try Demo Login" profile and for illustrative visuals.
 * Real accounts never read from this file; pages label anything shown from it as demo data.
 */
import type { HelpRequest, HelperMatch, Transaction, User } from "@/types";

export const demoUser: User = {
  id: "u1",
  name: "Shaik Mudwar Masood",
  displayName: "Shaik",
  email: "demo@commonground.app",
  avatar: "",
  bio: "Full-stack developer who loves teaching Python to neighbours.",
  skills: ["Python", "Web Development", "Tutoring", "Gardening"],
  interests: ["Open Source", "Cycling", "Urban Farming"],
  languages: ["English", "Telugu", "Hindi"],
  area: "Nellore, Andhra Pradesh",
  lat: 14.4426,
  lng: 79.9865,
  serviceRadius: 8,
  availability: { days: ["Mon", "Wed", "Sat"], slots: ["Evening"], remote: true },
  rating: 4.9,
  credits: 248,
  trustScore: 96,
  completedTasks: 42,
  hoursContributed: 118,
  communityImpactScore: 87,
  joinedDate: "2025-03-14",
  verificationStatus: "id_verified", role: "user",
  badges: [
    { id: "b1", label: "Neighbourhood Hero", icon: "🏅" },
    { id: "b2", label: "Mentor", icon: "🎓" },
    { id: "b3", label: "Rapid Responder", icon: "⚡" },
  ],
  achievements: ["100 hours given", "First ripple of 10", "5-star streak"],
  reviews: [
    { id: "r1", author: "Meera S.", rating: 5, text: "Patient, kind, and fixed my laptop in an hour.", date: "2026-10-02" },
    { id: "r2", author: "Ravi K.", rating: 5, text: "Helped me learn Python basics. Highly recommended!", date: "2026-09-18" },
  ],
};

export const nearbyRequests: HelpRequest[] = [
  { id: "q1", title: "Help setting up a Python script", description: "Need help automating a spreadsheet report.", category: "Tech Help", requiredSkill: "Python", estimatedHours: 2, lat: 14.4526, lng: 79.9965, radiusKm: 3, preferredTime: "Evening", privacy: "public", distanceKm: 1.2, author: "Meera S." },
  { id: "q2", title: "Garden bed building", description: "Raised beds for a community garden.", category: "Gardening", requiredSkill: "Gardening", estimatedHours: 4, lat: 14.4326, lng: 79.9765, radiusKm: 5, preferredTime: "Weekend", privacy: "public", distanceKm: 2.8, author: "Ravi K." },
  { id: "q3", title: "Maths tutoring for Grade 9", description: "Algebra revision before exams.", category: "Tutoring", requiredSkill: "Mathematics", estimatedHours: 3, lat: 14.4626, lng: 79.9665, radiusKm: 4, preferredTime: "Weekday evenings", privacy: "verified", distanceKm: 3.6, author: "Sana A." },
  { id: "q4", title: "Smartphone basics for seniors", description: "Teach video calling to my grandmother.", category: "Digital Assistance", requiredSkill: "Teaching", estimatedHours: 1, lat: 14.4466, lng: 79.9905, radiusKm: 2, preferredTime: "Morning", privacy: "public", distanceKm: 0.9, author: "Kiran P." },
];

export const helperMatches: HelperMatch[] = [
  { id: "h1", name: "Priya Nair", avatar: "", rating: 4.9, trustScore: 97, matchPercent: 96, distanceKm: 1.4, skills: ["Python", "Data Analysis", "Excel"], availability: "Available this evening", reasons: ["Strong Python Skill Match", "Within 2 km", "Available This Evening", "Excellent Community Reputation"] },
  { id: "h2", name: "Imran Shaikh", avatar: "", rating: 4.8, trustScore: 92, matchPercent: 89, distanceKm: 2.7, skills: ["Python", "Automation"], availability: "Available tomorrow", reasons: ["Python Skill Match", "Within 3 km", "Fast Responder"] },
  { id: "h3", name: "Lakshmi Devi", avatar: "", rating: 4.7, trustScore: 90, matchPercent: 81, distanceKm: 4.1, skills: ["Excel", "Tutoring"], availability: "Available weekends", reasons: ["Relevant Teaching Experience", "Great Reviews"] },
];

export const transactions: Transaction[] = [
  { id: "t1", label: "Tutored Meera — Python basics", amount: 30, date: "Today", type: "earned" },
  { id: "t2", label: "Garden help from Ravi", amount: -20, date: "Yesterday", type: "spent" },
  { id: "t3", label: "Laptop repair for Sana", amount: 45, date: "Nov 28", type: "earned" },
  { id: "t4", label: "Resume review by Priya", amount: -15, date: "Nov 24", type: "spent" },
  { id: "t5", label: "Community garden workshop", amount: 60, date: "Nov 19", type: "earned" },
];

export const weeklyContributions = [3, 5, 2, 6, 4, 8, 5];
export const monthlyGrowth = [12, 18, 22, 30, 41, 55, 68, 80, 96, 118];

export const successStories = [
  { id: "s1", title: "From zero to first job", body: "A neighbour learned Python in six weeks and landed her first developer role.", metric: "6 weeks" },
  { id: "s2", title: "A garden for everyone", body: "14 volunteers turned an empty lot into a thriving community garden.", metric: "14 helpers" },
  { id: "s3", title: "Grandma on video call", body: "One hour of patience reconnected a family across three countries.", metric: "1 hour" },
];

export const rippleNodes = [
  { id: "A", label: "Shaik", x: 0.12, y: 0.5 },
  { id: "B", label: "Meera", x: 0.3, y: 0.28 },
  { id: "C", label: "Ravi", x: 0.5, y: 0.62 },
  { id: "D", label: "Sana", x: 0.7, y: 0.3 },
  { id: "E", label: "Kiran", x: 0.88, y: 0.55 },
  { id: "F", label: "Priya", x: 0.5, y: 0.2 },
  { id: "G", label: "Imran", x: 0.72, y: 0.82 },
];
export const rippleLinks: [string, string][] = [
  ["A", "B"], ["B", "C"], ["C", "D"], ["D", "E"], ["B", "F"], ["C", "G"], ["F", "D"],
];
