const BATCH_SIZE = 20;

const items = $input.all();
const jobsById = new Map();

for (const item of items) {
  const job = item.json;
  const jobId = String(job.求人ID ?? '').trim();

  if (!jobId) {
    continue;
  }

  if (jobsById.has(jobId)) {
    continue;
  }

  jobsById.set(jobId, {
    ...job,
    求人ID: jobId,
  });
}

const jobs = [...jobsById.values()];
const batches = [];

for (let i = 0; i < jobs.length; i += BATCH_SIZE) {
  const batch = jobs.slice(i, i + BATCH_SIZE);

  batches.push({
    json: {
      batchIndex: batches.length + 1,
      jobCount: batch.length,
      jobIds: batch.map(job => job.求人ID),
      context: JSON.stringify(batch),
    },
  });
}

return batches;
