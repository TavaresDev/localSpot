"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Camera, Upload, Loader2, X } from "lucide-react";
import { uploadPhoto } from "@/lib/upload-photo";
import { toast } from "sonner";
import Image from "next/image";

interface PhotoUploadProps {
  onPhotosChange: (photos: string[]) => void;
  existingPhotos?: string[];
  maxPhotos?: number;
  className?: string;
}

export function PhotoUpload({ 
  onPhotosChange, 
  existingPhotos = [], 
  maxPhotos = 10,
  className = ""
}: PhotoUploadProps) {
  const [photos, setPhotos] = useState<string[]>(existingPhotos);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);
    const remainingSlots = maxPhotos - photos.length;
    
    if (fileArray.length > remainingSlots) {
      toast.error(`You can only upload ${remainingSlots} more photo${remainingSlots !== 1 ? 's' : ''}`);
      return;
    }

    setIsUploading(true);
    setUploadingCount(fileArray.length);
    
    try {
      const uploadPromises = fileArray.map(async (file) => {
        try {
          const result = await uploadPhoto(file);
          return result.url;
        } catch (error) {
          console.error('Failed to upload photo:', error);
          toast.error(`Failed to upload ${file.name}`);
          return null;
        }
      });

      const uploadedUrls = await Promise.all(uploadPromises);
      const successfulUploads = uploadedUrls.filter((url): url is string => url !== null);
      
      if (successfulUploads.length > 0) {
        const newPhotos = [...photos, ...successfulUploads];
        setPhotos(newPhotos);
        onPhotosChange(newPhotos);
        toast.success(`Successfully uploaded ${successfulUploads.length} photo${successfulUploads.length !== 1 ? 's' : ''}`);
      }
    } catch (error) {
      console.error('Batch upload error:', error);
      toast.error('Failed to upload photos');
    } finally {
      setIsUploading(false);
      setUploadingCount(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const removePhoto = (indexToRemove: number) => {
    const newPhotos = photos.filter((_, index) => index !== indexToRemove);
    setPhotos(newPhotos);
    onPhotosChange(newPhotos);
  };

  const movePhoto = (fromIndex: number, toIndex: number) => {
    const newPhotos = [...photos];
    const [movedPhoto] = newPhotos.splice(fromIndex, 1);
    newPhotos.splice(toIndex, 0, movedPhoto);
    setPhotos(newPhotos);
    onPhotosChange(newPhotos);
  };

  const canAddMore = photos.length < maxPhotos;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Upload Buttons */}
      {canAddMore && (
        <div className="flex gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            capture="environment"
            onChange={(e) => handleFileSelect(e.target.files)}
            className="hidden"
          />
          
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="flex-1"
          >
            {isUploading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Uploading {uploadingCount}...
              </>
            ) : (
              <>
                <Camera className="h-4 w-4 mr-2" />
                Take Photo
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="outline" 
            onClick={() => {
              if (fileInputRef.current) {
                fileInputRef.current.removeAttribute('capture');
                fileInputRef.current.click();
                // Re-add capture after click for next time
                setTimeout(() => {
                  if (fileInputRef.current) {
                    fileInputRef.current.setAttribute('capture', 'environment');
                  }
                }, 100);
              }
            }}
            disabled={isUploading}
            className="flex-1"
          >
            <Upload className="h-4 w-4 mr-2" />
            Upload Photos
          </Button>
        </div>
      )}

      {/* Photo Counter */}
      <div className="text-sm text-muted-foreground text-center">
        {photos.length} of {maxPhotos} photos {photos.length > 0 && "(tap to reorder)"}
      </div>

      {/* Photo Grid */}
      {photos.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {photos.map((photoUrl, index) => (
            <div 
              key={`${photoUrl}-${index}`}
              className={`group relative aspect-square rounded-lg overflow-hidden border-2 cursor-pointer transition-all hover:shadow-md ${
                index === 0 
                  ? 'border-blue-500 ring-2 ring-blue-200' 
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => {
                // Move clicked photo to first position
                if (index !== 0) {
                  movePhoto(index, 0);
                }
              }}
            >
              <Image
                src={photoUrl}
                alt={`Spot photo ${index + 1}`}
                fill
                className="object-cover"
                onError={(e) => {
                  e.currentTarget.src = "/placeholders/default-spot.svg";
                }}
              />
              
              {/* Primary photo indicator */}
              {index === 0 && (
                <div className="absolute top-2 left-2 bg-blue-500 text-white px-2 py-1 rounded-md text-xs font-medium">
                  Primary
                </div>
              )}
              
              {/* Remove button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removePhoto(index);
                }}
                className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Helper Text */}
      {photos.length > 0 && (
        <p className="text-sm text-muted-foreground">
          💡 The first photo will be used as the main spot image in listings and cards.
        </p>
      )}
    </div>
  );
}