"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlacesToSpotsSearch } from "@/components/places/places-to-spots-search";
import { CreateSpotFromPlaceModal } from "@/components/spots/create-spot-from-place-modal";
import { Business } from "@/lib/types/business";
import { CreateSpotResponse } from "@/lib/services/spotService";
import { Spot } from "@/lib/types/spots";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Info } from "lucide-react";

export default function CreateSpotsFromPlacesPage() {
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const router = useRouter();

  const handleCreateSpot = (business: Business) => {
    setSelectedBusiness(business);
    setIsModalOpen(true);
  };

  const handleSpotCreated = (spot: CreateSpotResponse | Spot) => {
    // Show success and optionally navigate to the created spot
    console.log("Spot created:", spot);
    // Navigate to the spot's page
    router.push(`/dashboard/spots/${spot.id}`);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedBusiness(null);
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Create Spots from Places</h1>
        <p className="text-muted-foreground mt-2">
          Search for places and convert them into longboarding spots
        </p>
      </div>

      {/* Info Card */}
      <Card className="border-blue-200 bg-blue-50 dark:bg-blue-900/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-blue-900 dark:text-blue-100">
            <Info className="h-5 w-5" />
            How it works
          </CardTitle>
        </CardHeader>
        <CardContent className="text-blue-800 dark:text-blue-200">
          <ul className="space-y-2 text-sm">
            <li>• Search for places like &quot;pump track&quot;, &quot;skate park&quot;, &quot;hill&quot;, etc.</li>
            <li>• Click &quot;Create Spot&quot; on any place that looks good for longboarding</li>
            <li>• The form will be pre-filled with place data - just adjust as needed</li>
            <li>• As an admin, your spots will be automatically approved and public</li>
          </ul>
        </CardContent>
      </Card>

      {/* Search Component */}
      <PlacesToSpotsSearch 
        onCreateSpot={handleCreateSpot}
        className="mt-6"
      />

      {/* Modal for creating spot */}
      <CreateSpotFromPlaceModal
        business={selectedBusiness}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={handleSpotCreated}
      />
    </div>
  );
}