import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function invalidRequest(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

function isValidObjectId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.Types.ObjectId.isValid(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw invalidRequest('Valid activity data is required');
  }

  const { userId, teamId, type, minutes } = input as {
    userId?: unknown;
    teamId?: unknown;
    type?: unknown;
    minutes?: unknown;
  };

  if (!isValidObjectId(userId) || !isValidObjectId(teamId)) {
    throw invalidRequest('Valid userId and teamId are required');
  }
  if (typeof type !== 'string' || type.trim().length === 0) {
    throw invalidRequest('A valid activity type is required');
  }
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw invalidRequest('Minutes must be a positive number');
  }

  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user || !team) {
    throw invalidRequest('User or team does not exist');
  }

  const activity = await Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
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
    throw invalidRequest('Valid team data is required');
  }

  const { name, mascot, members = [] } = input as {
    name?: unknown;
    mascot?: unknown;
    members?: unknown;
  };

  if (typeof name !== 'string' || name.trim().length === 0) {
    throw invalidRequest('A valid team name is required');
  }
  if (typeof mascot !== 'string' || mascot.trim().length === 0) {
    throw invalidRequest('A valid team mascot is required');
  }
  if (!Array.isArray(members) || members.some((member) => !isValidObjectId(member))) {
    throw invalidRequest('Members must contain valid user IDs');
  }

  const memberIds = [...new Set(members as string[])];
  const existingUsers = await User.find({ _id: { $in: memberIds } }).select('_id').lean();
  if (existingUsers.length !== memberIds.length) {
    throw invalidRequest('One or more team members do not exist');
  }

  const team = await Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: memberIds,
  });
  await User.updateMany({ _id: { $in: memberIds } }, { $set: { team: team._id } });
  return team.toObject();
}

export async function getLeaderboard() {
  const entries = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
    { $sort: { totalPoints: -1, _id: 1 } },
    {
      $lookup: {
        from: 'teams',
        localField: '_id',
        foreignField: '_id',
        as: 'team',
      },
    },
    { $unwind: '$team' },
  ]);

  return entries.map((entry, index) => ({
    teamName: entry.team.name,
    totalPoints: entry.totalPoints,
    rank: index + 1,
  }));
}

export async function suggestWorkouts(userEmail: string) {
  const normalizedEmail = decodeURIComponent(userEmail).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const activities = await Activity.find({ user: user._id }).lean();
  const activityTypes = activities.map((activity) => activity.type.toLowerCase());
  let focus = user.fitnessGoal.toLowerCase();

  if (activityTypes.includes('strength')) {
    focus = 'strength';
  } else if (activityTypes.some((type) => type.includes('run') || type.includes('cycle'))) {
    focus = 'endurance';
  } else if (!['strength', 'endurance'].includes(focus)) {
    focus = 'endurance';
  }

  const workouts = await Workout.find({ focus }).lean();
  if (workouts.length === 0) {
    const fallback = await Workout.find().limit(1).lean();
    return fallback.map((workout) => ({
      ...workout,
      reason: `Suggested for your ${focus} activity pattern`,
    }));
  }

  return workouts.map((workout) => ({
    ...workout,
    reason: focus === 'strength'
      ? 'Matched to your strength activity'
      : 'Matched to your run or endurance activity',
  }));
}

export { User };
