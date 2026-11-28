"use client";

import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/hooks/useAuth";
import { useSpot } from "@/lib/hooks/queries";
import { SpotForm } from "@/components/spots/spot-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2, MapPin } from "lucide-react";
import Link from "next/link";
import { Spot } from "@/lib/types/spots";
import SpotFormErrorBoundary from "@/components/error-boundaries/spot-form-error-boundary";

export default function EditSpotPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  
  const spotId = params.id as string;
  const { data: spot, isLoading, error } = useSpot(spotId);

  const handleSuccess = (data: Spot) => {
    // Redirect back to the spot details page
    router.push(`/spots/${data.id}`);
  };

  const handleCancel = () => {
    // Go back to spot details
    router.push(`/spots/${spotId}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading spot...</span>
        </div>
      </div>
    );
  }

  if (error || (!isLoading && !spot)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <MapPin className="h-5 w-5" />
              <span>Spot Not Found</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">
              {error?.message || "The spot you&apos;re trying to edit doesn&apos;t exist or has been removed."}
            </p>
            <Link href="/spots">
              <Button>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Spots
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Check if user can edit this spot (API will handle admin/moderator permissions)
  const canEdit = spot && user?.id === spot.userId;
  
  if (!canEdit) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <MapPin className="h-5 w-5" />
              <span>Access Denied</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">
              You don&apos;t have permission to edit this spot.
            </p>
            <Link href={`/spots/${spotId}`}>
              <Button>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Spot
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-background border-b sticky top-0 z-10">
        <div className="max-w-4xl mx-auto p-4">
          <div className="flex items-center space-x-4">
            <Link href={`/spots/${spotId}`}>
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>
            <h1 className="text-2xl font-semibold">Edit Spot</h1>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto p-4 py-8">
        <SpotFormErrorBoundary>
          <SpotForm
            initialData={spot}
            isEditing={true}
            onSubmit={handleSuccess}
            onCancel={handleCancel}
            fieldConfig={{
              showRoutePoints: true,
              showAdvancedFields: true,
              showLocationHelpers: true,
            }}
          />
        </SpotFormErrorBoundary>
      </div>
    </div>
  );
}