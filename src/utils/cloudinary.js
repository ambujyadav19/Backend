import {v2 as cloudinary} from "cloudinary"
import fs from "fs"


cloudinary.config({ 
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME, 
    api_key: process.env.CLOUDINARY_API_KEY, 
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const uploadOnCloudinary=async(localFilePath)=>{
    try {
        if(!localFilePath) return null;
        //upload the file on cloudinary
        const response= await cloudinary.uploader.upload(localFilePath,{
            resource_type:"auto"
        })
        //file has been uploaded successfully
        console.log("File is uploaded on cloudinary.",response.url);
        fs.unlinkSync(localFilePath);
        return response;
    } catch (error) {
        console.error("Cloudinary upload failed:", error);
        fs.unlinkSync(localFilePath) // remove the locally saved temprory file as the upload opration got failed
        return null;
    }
}


// to delete old avatar and cover image files from cludinary 
const deleteFromCloudinary = async (imageUrl) => {
    if (!imageUrl) return null;

    const parsedUrl = new URL(imageUrl);
    const uploadMarker = "/upload/";
    const uploadIndex = parsedUrl.pathname.indexOf(uploadMarker);
    const pathBeforeUpload = parsedUrl.pathname.slice(0, uploadIndex);
    const pathPrefixSegments = pathBeforeUpload.split("/");

    if (
        uploadIndex === -1 ||
        !parsedUrl.hostname.endsWith(".cloudinary.com") ||
        pathPrefixSegments[1] !== process.env.CLOUDINARY_CLOUD_NAME
    ) {
        throw new Error("Invalid Cloudinary URL");
    }

    const resourceType = pathPrefixSegments.pop();
    const pathSegments = parsedUrl.pathname
        .slice(uploadIndex + uploadMarker.length)
        .split("/");
    const versionIndex = pathSegments.findIndex((segment) => /^v\d+$/.test(segment));

    if (!["image", "video", "raw"].includes(resourceType) || versionIndex === -1) {
        throw new Error("Unable to determine Cloudinary asset details from URL");
    }

    const publicIdSegments = pathSegments.slice(versionIndex + 1);
    const lastSegment = publicIdSegments[publicIdSegments.length - 1];

    if (!lastSegment) {
        throw new Error("Unable to determine Cloudinary public ID from URL");
    }

    publicIdSegments[publicIdSegments.length - 1] = lastSegment.replace(/\.[^.]+$/, "");
    const publicId = publicIdSegments.map(decodeURIComponent).join("/");
    const result = await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });

    if (result.result !== "ok" && result.result !== "not found") {
        throw new Error(`Cloudinary deletion failed: ${result.result}`);
    }

    return result;
}

export {uploadOnCloudinary, deleteFromCloudinary}