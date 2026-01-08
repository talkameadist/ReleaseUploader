/**
 * WAV File Validator for Believe Distribution
 * Validates audio files meet distribution requirements:
 * - Bit depth: 16 or 24-bit
 * - Sample rate: 44100, 48000, or 96000 Hz
 * - Channels: 2 (stereo)
 * - Consistency across all tracks in a release
 */

const ACCEPTED_BIT_DEPTHS = [16, 24];
const ACCEPTED_SAMPLE_RATES = [44100, 48000, 96000];
const REQUIRED_CHANNELS = 2; // Stereo

/**
 * Read WAV file header and extract audio properties
 */
export async function readWavFileInfo(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const arrayBuffer = e.target.result;
        const dataView = new DataView(arrayBuffer);

        // Read RIFF header
        const riffHeader = String.fromCharCode(
          dataView.getUint8(0),
          dataView.getUint8(1),
          dataView.getUint8(2),
          dataView.getUint8(3)
        );

        if (riffHeader !== 'RIFF') {
          reject('Not a valid WAV file (missing RIFF header)');
          return;
        }

        // Read WAVE header
        const waveHeader = String.fromCharCode(
          dataView.getUint8(8),
          dataView.getUint8(9),
          dataView.getUint8(10),
          dataView.getUint8(11)
        );

        if (waveHeader !== 'WAVE') {
          reject('Not a valid WAV file (missing WAVE header)');
          return;
        }

        // Find fmt chunk
        let offset = 12;
        while (offset < arrayBuffer.byteLength) {
          const chunkId = String.fromCharCode(
            dataView.getUint8(offset),
            dataView.getUint8(offset + 1),
            dataView.getUint8(offset + 2),
            dataView.getUint8(offset + 3)
          );

          const chunkSize = dataView.getUint32(offset + 4, true);

          if (chunkId === 'fmt ') {
            // Found format chunk - read audio properties
            const audioFormat = dataView.getUint16(offset + 8, true);
            const channels = dataView.getUint16(offset + 10, true);
            const sampleRate = dataView.getUint32(offset + 12, true);
            const bitsPerSample = dataView.getUint16(offset + 22, true);

            resolve({
              fileName: file.name,
              bitDepth: bitsPerSample,
              sampleRate: sampleRate,
              channels: channels,
              audioFormat: audioFormat
            });
            return;
          }

          // Move to next chunk
          offset += 8 + chunkSize;
        }

        reject('WAV format chunk (fmt) not found');
      } catch (error) {
        reject(`Error parsing WAV file: ${error.message}`);
      }
    };

    reader.onerror = () => {
      reject('Error reading file');
    };

    // Read first 1KB which should contain the header
    const blob = file.slice(0, 1024);
    reader.readAsArrayBuffer(blob);
  });
}

/**
 * Validate a single WAV file
 */
export function validateWavFile(wavInfo) {
  const errors = [];

  // Check bit depth
  if (!ACCEPTED_BIT_DEPTHS.includes(wavInfo.bitDepth)) {
    errors.push(`סיביות לא תקינות: ${wavInfo.bitDepth}-bit (חייב להיות 16 או 24)`);
  }

  // Check sample rate
  if (!ACCEPTED_SAMPLE_RATES.includes(wavInfo.sampleRate)) {
    errors.push(`קצב דגימה לא תקין: ${wavInfo.sampleRate} Hz (חייב להיות 44100, 48000, או 96000)`);
  }

  // Check channels
  if (wavInfo.channels !== REQUIRED_CHANNELS) {
    errors.push(`ערוצים לא תקינים: ${wavInfo.channels} (חייב להיות סטריאו/2 ערוצים)`);
  }

  return {
    valid: errors.length === 0,
    errors: errors,
    info: wavInfo
  };
}

/**
 * Check consistency across multiple WAV files
 */
export function checkConsistency(wavInfos) {
  if (wavInfos.length <= 1) {
    return {
      consistent: true,
      message: null
    };
  }

  const first = wavInfos[0];
  const mismatches = [];

  // Check if all files have same bit depth
  const bitDepthMismatch = wavInfos.some(info => info.bitDepth !== first.bitDepth);
  if (bitDepthMismatch) {
    const grouped = {};
    wavInfos.forEach(info => {
      const key = `${info.bitDepth}-bit`;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(info.fileName);
    });

    mismatches.push({
      type: 'bit-depth',
      message: 'אי-התאמה בסיביות',
      details: grouped
    });
  }

  // Check if all files have same sample rate
  const sampleRateMismatch = wavInfos.some(info => info.sampleRate !== first.sampleRate);
  if (sampleRateMismatch) {
    const grouped = {};
    wavInfos.forEach(info => {
      const key = `${info.sampleRate} Hz`;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(info.fileName);
    });

    mismatches.push({
      type: 'sample-rate',
      message: 'אי-התאמה בקצב דגימה',
      details: grouped
    });
  }

  return {
    consistent: mismatches.length === 0,
    mismatches: mismatches,
    expectedFormat: `${first.bitDepth}-bit, ${first.sampleRate} Hz`
  };
}

/**
 * Validate all audio files in a release
 */
export async function validateRelease(tracks) {
  const results = {
    valid: true,
    consistent: true,
    invalidFiles: [],
    validFiles: [],
    consistencyIssues: null,
    summary: ''
  };

  // Validate each file individually
  for (const track of tracks) {
    if (!track.file_url || !track.audioFile) {
      continue; // Skip tracks without audio files
    }

    try {
      const wavInfo = await readWavFileInfo(track.audioFile);
      const validation = validateWavFile(wavInfo);

      if (validation.valid) {
        results.validFiles.push({
          trackName: track.title || 'ללא שם',
          ...validation.info
        });
      } else {
        results.valid = false;
        results.invalidFiles.push({
          trackName: track.title || 'ללא שם',
          errors: validation.errors,
          info: validation.info
        });
      }
    } catch (error) {
      results.valid = false;
      results.invalidFiles.push({
        trackName: track.title || 'ללא שם',
        errors: [error]
      });
    }
  }

  // Check consistency if all files are valid
  if (results.valid && results.validFiles.length > 1) {
    const consistency = checkConsistency(results.validFiles);
    results.consistent = consistency.consistent;
    results.consistencyIssues = consistency.mismatches;
    results.expectedFormat = consistency.expectedFormat;
  }

  // Generate summary
  if (!results.valid) {
    results.summary = '✗ לא מוכן להפצה ב-Believe - קבצים לא תקינים';
  } else if (!results.consistent) {
    results.summary = '✗ לא מוכן להפצה ב-Believe - אי-התאמה בין הקבצים';
  } else if (results.validFiles.length === 0) {
    results.summary = '✗ לא מוכן להפצה ב-Believe - לא נמצאו קבצים';
  } else {
    results.summary = `✓ מוכן להפצה ב-Believe (${results.validFiles.length} קבצים)`;
  }

  return results;
}
