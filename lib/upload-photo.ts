export const uploadPhoto = async (file: File): Promise<{ url: string; filename: string }> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/api/upload-photo', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to upload photo');
  }

  return response.json();
};

export const uploadMultiplePhotos = async (files: File[]): Promise<{ url: string; filename: string }[]> => {
  const uploadPromises = files.map(file => uploadPhoto(file));
  return Promise.all(uploadPromises);
};