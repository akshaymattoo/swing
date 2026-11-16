import fs from 'node:fs/promises';
import path from 'node:path';

const carolinePath = process.argv[2];
const precisionPath = process.argv[3];
const outputPath = process.argv[4] ?? 'src/infrastructure/database/videoWorkoutCatalog.json';
const approvedPath = new URL('./approved-video-workout-ids.json', import.meta.url);

if (!carolinePath || !precisionPath) {
  throw new Error(
    'Usage: node scripts/build-video-catalog-from-json.mjs <workouts_caroline.json> <workouts_precision_kettlebells.json> [output.json]'
  );
}

const [carolineSource, precisionSource, existingCatalog] = await Promise.all([
  readSource(carolinePath),
  readSource(precisionPath),
  fs.readFile(outputPath, 'utf8').then(JSON.parse)
]);

const excludedContent = /mobility|stretch|warm.?up|cool.?down|tutorial|how to|mistake|review|podcast|workout plan|habits/i;
const bodyPartOnly = /\b(ab|abs|arms?|shoulders?|legs?|glutes?|booty|core|upper body|lower body|back|chest|biceps|triceps|calves|thighs|hamstrings?)\b/i;
const seasonalIds = new Set(['9ld28ugcdpI', 'czzL1VtVV4A', 'cbKkB3POqaY', 'Ubj-a2DcyJw']);

async function readSource(filePath) {
  const source = JSON.parse(await fs.readFile(filePath, 'utf8'));
  if (!Array.isArray(source.videos)) throw new Error(`Expected a videos array in ${filePath}`);
  return source.videos;
}

function isBaseCandidate(video) {
  return video.is_long_form === true
    && video.is_live !== true
    && video.content_type === 'workout'
    && video.duration_seconds >= 10 * 60
    && video.duration_seconds < 40 * 60
    && !excludedContent.test(video.title)
    && (/full body|total body/i.test(video.title) || !bodyPartOnly.test(video.title));
}

function isBodyweightCandidate(video) {
  const equipment = (video.equipment ?? []).map((item) => String(item).toLowerCase());
  const bodyweightTitle = /no equipment|bodyweight|no weights|calisthenics/i.test(video.title);
  const hasOtherEquipment = equipment.some((item) => !['bodyweight', 'none', 'mat'].includes(item));
  return isBaseCandidate(video)
    && (equipment.includes('bodyweight') || equipment.includes('none') || bodyweightTitle)
    && !hasOtherEquipment;
}

function isKettlebellCandidate(video) {
  const equipment = (video.equipment ?? []).map((item) => String(item).toLowerCase());
  return isBaseCandidate(video)
    && (equipment.includes('kettlebell') || /kettlebell|\bkb\b/i.test(video.title))
    && !/double kettlebell|\bdoubles?\b/i.test(video.title);
}

function normalize(video, equipment) {
  return {
    id: `youtube-${video.video_id}`,
    youtubeVideoId: video.video_id,
    title: video.title.trim(),
    channelName: video.channel?.name?.trim() || video.channel?.handle?.trim() || 'YouTube coach',
    youtubeUrl: video.url || `https://www.youtube.com/watch?v=${video.video_id}`,
    durationSeconds: video.duration_seconds,
    equipment,
    focus: [...new Set([
      ...(video.workout_types ?? []),
      ...(video.target_body_parts ?? []),
      ...(video.difficulty_levels ?? [])
    ])].join(', ') || 'full body',
    publishedText: video.published_at ?? '',
    contentKind: 'follow_along',
    viewCount: video.view_count ?? 0,
    wodEligible: false
  };
}

// growingannanas is the established bodyweight library. Caroline Girvan expands it;
// Precision Kettlebells is the sole kettlebell source. Vadim is intentionally omitted.
const growingannanas = existingCatalog.filter((video) =>
  video.channelName === 'growingannanas' && video.equipment === 'bodyweight'
);
const caroline = carolineSource.filter(isBodyweightCandidate).map((video) => normalize(video, 'bodyweight'));
const precision = precisionSource.filter(isKettlebellCandidate).map((video) => normalize(video, 'kettlebell'));

// Keep holiday overrides even when a source refresh changes the regular ranking criteria.
const seasonalFallbacks = existingCatalog.filter((video) => seasonalIds.has(video.youtubeVideoId));
const videos = [...new Map(
  [...growingannanas, ...caroline, ...precision, ...seasonalFallbacks]
    .map((video) => [video.youtubeVideoId, { ...video, wodEligible: false }])
).values()];

const selected = ['kettlebell', 'bodyweight'].flatMap((equipment) => videos
  .filter((video) => video.equipment === equipment && !seasonalIds.has(video.youtubeVideoId))
  .sort((left, right) => right.viewCount - left.viewCount
    || left.youtubeVideoId.localeCompare(right.youtubeVideoId))
  .slice(0, 60));

if (selected.length !== 120) throw new Error(`Expected 120 selected videos, found ${selected.length}`);
const approvedIds = new Set(selected.map((video) => video.youtubeVideoId));
for (const video of videos) video.wodEligible = approvedIds.has(video.youtubeVideoId);

await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(outputPath, `${JSON.stringify(videos, null, 2)}\n`);
await fs.writeFile(approvedPath, `${JSON.stringify(selected.map((video) => video.youtubeVideoId), null, 2)}\n`);

const bodyweightChannels = Object.fromEntries(
  [...new Set(selected.filter((video) => video.equipment === 'bodyweight').map((video) => video.channelName))]
    .map((channel) => [channel, selected.filter((video) => video.channelName === channel).length])
);
console.log(
  `Wrote ${videos.length} catalog videos and selected 120 Workout-of-the-Day videos `
  + `(60 Precision kettlebell, 60 bodyweight: ${JSON.stringify(bodyweightChannels)})`
);
