import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid activity'), { status: 400 });
  }
  const { userId, teamId, type, minutes } = input as {
    userId?: unknown;
    teamId?: unknown;
    type?: unknown;
    minutes?: unknown;
  };
  if (typeof userId !== 'string' || typeof teamId !== 'string' ||
      typeof type !== 'string' || typeof minutes !== 'number' ||
      minutes < 1 || !mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(teamId)) {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }
  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user || !team) {
    throw Object.assign(new Error('User or team not found'), { status: 404 });
  }
  const activity = await Activity.create({
    user: userId,
    team: teamId,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Team name is required'), { status: 400 });
  }
  const { name, mascot, members = [] } = input as { name?: unknown; mascot?: unknown; members?: unknown };
  if (typeof name !== 'string' || !name.trim()) {
    throw Object.assign(new Error('Team name is required'), { status: 400 });
  }
  if (typeof mascot !== 'string') {
    throw Object.assign(new Error('Team mascot is required'), { status: 400 });
  }
  if (!Array.isArray(members) || members.some((member) => typeof member !== 'string' || !mongoose.isValidObjectId(member))) {
    throw Object.assign(new Error('Invalid team members'), { status: 400 });
  }
  const team = await Team.create({ name: name.trim(), mascot, members });
  return team.toObject();
}

export async function getLeaderboard() {
  const teams = await Team.find().lean();
  const totals = await Promise.all(teams.map(async (team) => ({
    teamName: team.name,
    totalPoints: (await Activity.aggregate([
      { $match: { team: team._id } },
      { $group: { _id: null, totalPoints: { $sum: '$points' } } },
    ]))[0]?.totalPoints ?? 0,
  })));
  return totals
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: decodeURIComponent(userEmail) }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }
  const recentActivities = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(5).lean();
  const recentTypes = new Set(recentActivities.map((activity) => activity.type));
  let focus = user.fitnessGoal;
  if (recentTypes.has('run')) focus = 'endurance';
  if (recentTypes.has('strength')) focus = 'strength';

  const workouts = await Workout.find({ focus }).lean();
  const suggestions = workouts.length > 0 ? workouts : await Workout.find().lean();
  return suggestions.map((workout) => ({
    ...workout,
    reason: recentTypes.size > 0
      ? `Matches your ${focus} goal and recent ${[...recentTypes][0]} activity`
      : `Matches your ${focus} fitness goal`,
  }));
}

export { User };
