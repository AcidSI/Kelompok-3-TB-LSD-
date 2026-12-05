const apiUrl = process.env.API_URL || 'http://localhost:3000';
const token = process.env.STUDENT_TOKEN;
const slotId = process.env.SLOT_ID;
const requestCount = Number(process.env.REQUEST_COUNT || 12);

if (!token || !slotId || !Number.isInteger(requestCount) || requestCount < 2 || requestCount > 100) {
  console.error('Set STUDENT_TOKEN and SLOT_ID; REQUEST_COUNT must be an integer from 2 to 100.');
  process.exit(1);
}

async function bookOnce() {
  const response = await fetch(`${apiUrl}/mahasiswa/slot/${encodeURIComponent(slotId)}/booking`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.status;
}

async function main() {
  const statuses = await Promise.all(
    Array.from({ length: requestCount }, () => bookOnce()),
  );
  const successCount = statuses.filter((status) => status === 200).length;
  const conflictCount = statuses.filter((status) => status === 409).length;

  console.info(`Permintaan: ${requestCount}; berhasil: ${successCount}; konflik: ${conflictCount}.`);
  if (successCount !== 1 || conflictCount !== requestCount - 1) {
    throw new Error('Ekspektasi race condition gagal: hanya satu booking harus berhasil.');
  }
}

main().catch((error) => {
  console.error('Pengujian race condition gagal:', error.message);
  process.exitCode = 1;
});
