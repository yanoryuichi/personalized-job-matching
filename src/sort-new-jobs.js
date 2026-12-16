const zone = 'Asia/Tokyo';

function getDetectedDate(item) {
  const value = item.json.fields?.['初回検出日時'];

  return DateTime
    .fromISO(String(value ?? ''), { setZone: true })
    .setZone(zone)
    .toISODate() ?? '';
}

function getScore(item) {
  return Number(item.json.fields?.['スコア'] ?? 0);
}

return $input.all().sort((a, b) => {
  // 初回検出日：降順
  const dateDiff = getDetectedDate(b)
    .localeCompare(getDetectedDate(a));

  if (dateDiff !== 0) {
    return dateDiff;
  }

  // 同じ初回検出日の求人はスコア降順
  return getScore(b) - getScore(a);
});
