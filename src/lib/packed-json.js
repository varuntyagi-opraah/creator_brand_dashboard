import { gunzipSync, strFromU8 } from 'fflate';

// Keep the archive in the standalone HTML, but only unpack a dataset when its view opens.
export function packedJson(encoded) {
  let data;
  return () => {
    if (data === undefined) {
      const binary = atob(encoded);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      data = JSON.parse(strFromU8(gunzipSync(bytes)));
    }
    return data;
  };
}
