"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Camera, Loader2 } from "lucide-react";
import { uploadPhoto } from "@/lib/upload-photo";
import { toast } from "sonner";
import { SpotService } from "@/lib/services/spotService";

interface AddPhotoButtonProps {
  spotId: string;
  currentPhotos: string[];
  onPhotoAdded?: (newPhotos: string[]) => void;
  variant?: "default" | "outline" | "ghost";
  size?: "sm" | "default" | "lg";
}

export function AddPhotoButton({ 
  spotId, 
  currentPhotos, 
  onPhotoAdded,
  variant = "outline",
  size = "sm"
}: AddPhotoButtonProps) {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const file = files[0]; // Only handle one file for quick upload
    setIsUploading(true);

    try {
      // Upload the photo
      const result = await uploadPhoto(file);
      const newPhotos = [...currentPhotos, result.url];

      // Update the spot with new photos
      await SpotService.updateSpot(spotId, { photos: newPhotos });
      
      toast.success("Photo added successfully!");
      
      // Notify parent component
      if (onPhotoAdded) {
        onPhotoAdded(newPhotos);
      }
    } catch (error) {
      console.error('Failed to add photo:', error);
      toast.error("Failed to add photo");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => handlePhotoUpload(e.target.files)}
        className="hidden"
      />
      
      <Button
        className="w-full"
        variant={variant}
        size={size}
        onClick={() => fileInputRef.current?.click()}
        disabled={isUploading}
      >
        {isUploading ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Uploading...
          </>
        ) : (
          <>
            <Camera className="h-4 w-4 mr-2" />
            Add Photo
          </>
        )}
      </Button>
    </>
  );
}