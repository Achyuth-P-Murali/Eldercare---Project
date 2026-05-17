const axios = require('axios');

// ─────────────────────────────────────────────
// ML API URL
// ─────────────────────────────────────────────
const ML_API_URL = 'http://localhost:8000';

// ─────────────────────────────────────────────
// CATEGORY → SKILL MAPPING
// ─────────────────────────────────────────────
const CATEGORY_SKILL_MAP = {
  Medical: ['medical', 'nursing', 'healthcare', 'first aid'],
  Emergency: ['first aid', 'emergency', 'medical'],
  Grocery: ['grocery', 'shopping', 'errands'],
  Transportation: ['driving', 'transportation', 'vehicle'],
  Companionship: ['companionship', 'social', 'communication'],
  'Home Repair': ['home repair', 'handyman', 'maintenance', 'plumbing', 'electrical'],
  'Technology Help': ['technology', 'computer', 'IT'],
  Other: [],
};

// ─────────────────────────────────────────────
// 1. ANALYZE REQUEST (ML CALL)
// ─────────────────────────────────────────────
const analyzeRequest = async (title, description) => {
  try {
    const response = await axios.post(`${ML_API_URL}/predict`, {
      title,
      description,
    });

    const data = response.data;

    return {
      category: data.category,
      priority: data.priority,
      ai_category_confidence: data.category_confidence,
      ai_priority_confidence: data.priority_confidence,
    };
  } catch (err) {
    console.error('ML Service Error:', err.message);

    return {
      category: 'Other',
      priority: 'Medium',
      ai_category_confidence: 0,
    };
  }
};

// ─────────────────────────────────────────────
// 2. MATCH VOLUNTEERS TO REQUEST
// ─────────────────────────────────────────────
const matchVolunteers = (request, volunteers) => {
  const requiredSkills = CATEGORY_SKILL_MAP[request.category] || [];

  const scored = volunteers
    .filter((v) => v.verified && v.availability)
    .map((volunteer) => {
      let score = 0;

      const breakdown = {
        skillMatch: 0,
        availabilityScore: 0,
        ratingScore: 0,
        priorityBonus: 0,
      };

      // Skill match
      if (requiredSkills.length > 0) {
        const volunteerSkills = (volunteer.skills || []).map((s) => s.toLowerCase());

        const matchCount = requiredSkills.filter((skill) =>
          volunteerSkills.some((vs) => vs.includes(skill) || skill.includes(vs))
        ).length;

        breakdown.skillMatch = Math.round((matchCount / requiredSkills.length) * 40);
      } else {
        breakdown.skillMatch = 20;
      }

      // Availability
      breakdown.availabilityScore = volunteer.availability ? 20 : 0;

      // Rating
      if (volunteer.rating && volunteer.rating.count > 0) {
        breakdown.ratingScore = Math.round((volunteer.rating.average / 5) * 30);
      } else {
        breakdown.ratingScore = 15;
      }

      // Priority bonus
      breakdown.priorityBonus =
        request.priority === 'High' ? 20 :
        request.priority === 'Medium' ? 10 : 5;

      score =
        breakdown.skillMatch +
        breakdown.availabilityScore +
        breakdown.ratingScore +
        breakdown.priorityBonus;

      return {
        volunteer_id: volunteer._id,
        volunteerId: volunteer.volunteer_id,
        score: Math.min(score, 100),
        scoreBreakdown: breakdown,
        volunteerName: volunteer.user?.name || 'Unknown',
      };
    });

  return scored.sort((a, b) => b.score - a.score);
};

// ─────────────────────────────────────────────
// EXPORTS
// ─────────────────────────────────────────────
module.exports = {
  analyzeRequest,
  matchVolunteers,
};