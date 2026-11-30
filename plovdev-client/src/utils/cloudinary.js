/**
 * Automatically transforms Cloudinary URLs to use auto-format (f_auto) and auto-quality (q_auto).
 * Also optionally applies dynamic scaling width/height if provided.
 */
export const getOptimizedCloudinaryUrl = (url, options = {}) => {
  if (!url || typeof url !== "string" || !url.includes("cloudinary.com")) {
    return url;
  }

  // Check if it already has transformations applied
  if (url.includes("/upload/f_auto") || url.includes("/upload/q_auto")) {
    return url;
  }

  // Find the "/upload/" part of the Cloudinary URL
  const uploadIndex = url.indexOf("/upload/");
  if (uploadIndex === -1) {
    return url;
  }

  const insertIndex = uploadIndex + "/upload/".length;
  
  // Prepare transformations
  let transforms = "f_auto,q_auto";
  if (options.width) {
    transforms += `,w_${options.width}`;
  }
  if (options.height) {
    transforms += `,h_${options.height}`;
  }
  if (options.crop) {
    transforms += `,c_${options.crop}`;
  }

  // Insert transformations into the URL
  return `${url.slice(0, insertIndex)}${transforms}/${url.slice(insertIndex)}`;
};
