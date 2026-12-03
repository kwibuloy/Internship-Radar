// Cache tag for everything the home page reads from Blob storage. Routes that save new results
// (search, scheduled search, import) call revalidateTag(RADAR_DATA_TAG, { expire: 0 }).
export const RADAR_DATA_TAG = "radar-data";
