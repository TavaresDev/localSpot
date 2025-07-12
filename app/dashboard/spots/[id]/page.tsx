"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { SpotWithUser } from "@/lib/types/spots";
import { useAuth } from "@/lib/hooks/useAuth";
import { useSpot } from "@/lib/hooks/queries";
import { SpotInfoSection } from "@/components/spots/spot-info-section";
import { SpotEventsSection } from "@/components/spots/spot-events-section";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  ArrowLeft, 
  Edit,
  Trash2,
  Check,
  X,
  Eye,
  Shield,
  AlertTriangle,
  MapPin,
  User,
  Loader2,
  Calendar
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

type SpotWithEvents = SpotWithUser & {
  events?: any[];
  _count?: {
    events: number;
  };
};

export default function AdminSpotDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [isUpdating, setIsUpdating] = useState(false);
  
  const spotId = params.id as string;
  const { data: spot, isLoading, error } = useSpot(spotId);

  const handleStatusChange = async (newStatus: "approved" | "rejected" | "pending") => {
    if (!spot || !user) return;

    try {
      setIsUpdating(true);
      
      const response = await fetch(`/api/spots/${spot.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        throw new Error("Failed to update spot status");
      }

      toast.success(`Spot ${newStatus} successfully!`);
    } catch (error) {
      console.error("Error updating spot status:", error);
      toast.error("Failed to update spot status");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteSpot = async () => {
    if (!spot || !confirm("Are you sure you want to delete this spot? This action cannot be undone.")) {
      return;
    }

    try {
      setIsUpdating(true);
      
      const response = await fetch(`/api/spots/${spot.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error("Failed to delete spot");
      }

      toast.success("Spot deleted successfully!");
      router.push("/dashboard/spots");
    } catch (error) {
      console.error("Error deleting spot:", error);
      toast.error("Failed to delete spot");
      setIsUpdating(false);
    }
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
              {error?.message || "The spot you're looking for doesn't exist or has been removed."}
            </p>
            <Link href="/dashboard/spots">
              <Button>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Admin Spots
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // This should never happen due to the error check above, but TypeScript needs assurance
  if (!spot) {
    return null;
  }

  const isOwner = user?.id === spot.userId;
  const isModerator = false; // Role checking removed for now
  const canModerate = isModerator || isOwner;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-background border-b sticky top-0 z-10">
        <div className="max-w-6xl mx-auto p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/dashboard/spots">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Admin
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-semibold">{spot.name}</h1>
                <p className="text-sm text-muted-foreground">
                  Admin Spot Management
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" asChild>
                <Link href={`/spots/${spot.id}`}>
                  <Eye className="h-4 w-4 mr-2" />
                  View Public
                </Link>
              </Button>
              
              {canModerate && (
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/dashboard/spots/${spot.id}/edit`}>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto p-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-3 space-y-6">
            <SpotInfoSection spot={spot} />
            <SpotEventsSection 
              spotId={spot.id} 
              events={[]} 
              spotName={spot.name}
            />
          </div>

          {/* Admin Sidebar */}
          <div className="space-y-6">
            
            {/* Moderation Actions */}
            {isModerator && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center text-lg">
                    <Shield className="mr-2 h-5 w-5" />
                    Moderation
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Status Actions</label>
                    <div className="grid grid-cols-1 gap-2">
                      {spot.status !== "approved" && (
                        <Button 
                          size="sm" 
                          className="bg-green-600 hover:bg-green-700"
                          onClick={() => handleStatusChange("approved")}
                          disabled={isUpdating}
                        >
                          <Check className="h-4 w-4 mr-2" />
                          Approve
                        </Button>
                      )}
                      
                      {spot.status !== "rejected" && (
                        <Button 
                          size="sm" 
                          variant="destructive"
                          onClick={() => handleStatusChange("rejected")}
                          disabled={isUpdating}
                        >
                          <X className="h-4 w-4 mr-2" />
                          Reject
                        </Button>
                      )}
                      
                      {spot.status !== "pending" && (
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleStatusChange("pending")}
                          disabled={isUpdating}
                        >
                          <AlertTriangle className="h-4 w-4 mr-2" />
                          Mark Pending
                        </Button>
                      )}
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-destructive">Danger Zone</label>
                    <Button 
                      size="sm" 
                      variant="destructive"
                      onClick={handleDeleteSpot}
                      disabled={isUpdating}
                      className="w-full"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete Spot
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Admin Stats */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Admin Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Current Status</span>
                  <Badge 
                    variant={spot.status === "approved" ? "default" : 
                            spot.status === "rejected" ? "destructive" : "secondary"}
                  >
                    {spot.status}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Visibility</span>
                  <Badge variant="outline">{spot.visibility}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Events</span>
                  <span className="font-medium">0</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Created</span>
                  <span className="font-medium">
                    {new Date(spot.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Last Updated</span>
                  <span className="font-medium">
                    {new Date(spot.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button variant="outline" className="w-full" asChild>
                  <Link href={`/events/create?spotId=${spot.id}`}>
                    <Calendar className="h-4 w-4 mr-2" />
                    Create Event
                  </Link>
                </Button>
                
                <Button variant="outline" className="w-full" asChild>
                  <Link href={`/map?spotId=${spot.id}`}>
                    <MapPin className="h-4 w-4 mr-2" />
                    View on Map
                  </Link>
                </Button>
                
                <Button variant="outline" className="w-full" asChild>
                  <Link href={`/events?spotId=${spot.id}`}>
                    <Calendar className="h-4 w-4 mr-2" />
                    View All Events
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {/* Creator Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Created By</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full flex items-center justify-center">
                    <User className="h-5 w-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{spot.user?.name || 'Unknown User'}</p>
                    <p className="text-sm text-muted-foreground">
                      User ID: {spot.userId}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}