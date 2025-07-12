"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Check,
  X,
  Clock,
  Shield
} from "lucide-react";
import { SpotCard } from "@/components/spots/spot-card";
import { SpotWithUser } from "@/lib/types/spots";

// Types for moderation
interface ModerationItem {
  id: string;
  contentType: "spot" | "event" | "collection";
  contentId: string;
  status: "pending" | "approved" | "rejected";
  feedback?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
  moderator?: {
    id: string;
    name: string;
    image?: string;
  };
}

interface ModerationResponse {
  moderationQueue: ModerationItem[];
  pagination: {
    limit: number;
    offset: number;
    total: number;
  };
}

export default function ModerationPage() {
  // NEW: Direct spots fetching
  const [allSpots, setAllSpots] = useState<SpotWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("pending");

  // OLD: Moderation queue system (commented out for now)
  const [moderationItems, setModerationItems] = useState<ModerationItem[]>([]);
  const [spots, setSpots] = useState<Record<string, SpotWithUser>>({});

  const fetchAllSpots = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/spots?limit=100`);

      if (!response.ok) {
        throw new Error("Failed to fetch spots");
      }

      const data = await response.json();
      setAllSpots(data.spots || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllSpots();
  }, [fetchAllSpots]);

  // OLD: Moderation queue fetching (commented out)

  const fetchModerationQueue = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/moderation?status=${activeTab}&contentType=spot`);

      if (!response.ok) {
        throw new Error("Failed to fetch moderation queue");
      }

      const data: ModerationResponse = await response.json();
      setModerationItems(data.moderationQueue);

      // Fetch spot details for each moderation item
      const spotIds = data.moderationQueue
        .filter(item => item.contentType === "spot")
        .map(item => item.contentId);

      if (spotIds.length > 0) {
        await fetchSpotDetails(spotIds);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  const fetchSpotDetails = async (spotIds: string[]) => {
    try {
      const spotPromises = spotIds.map(async (id) => {
        const response = await fetch(`/api/spots/${id}`);
        if (response.ok) {
          return response.json();
        }
        return null;
      });

      const spotResults = await Promise.all(spotPromises);
      const spotsMap: Record<string, SpotWithUser> = {};

      spotResults.forEach((spot) => {
        if (spot) {
          spotsMap[spot.id] = spot;
        }
      });

      setSpots(spotsMap);
    } catch (err) {
      console.error("Error fetching spot details:", err);
    }
  };


  const handleModeration = async (itemId: string, action: "approve" | "reject", feedback?: string) => {
    try {
      const response = await fetch(`/api/moderation/${itemId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action,
          feedback,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update moderation status");
      }

      // Refresh the moderation queue
      await fetchModerationQueue();
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent mx-auto mb-4" />
            <p className="text-muted-foreground">Loading moderation queue...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-6">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-6">
            <p className="text-red-700">❌ {error}</p>
            <Button onClick={fetchModerationQueue} className="mt-4">
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Content Moderation</h1>
        <p className="text-muted-foreground mt-2">
          Review and approve community-submitted spots
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Clock className="h-5 w-5 text-yellow-600" />
              <div>
                <p className="text-sm font-medium">Pending Review</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {moderationItems.filter(item => item.status === "pending").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Check className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm font-medium">Approved Today</p>
                <p className="text-2xl font-bold text-green-600">
                  {moderationItems.filter(item =>
                    item.status === "approved" &&
                    new Date(item.reviewedAt || "").toDateString() === new Date().toDateString()
                  ).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <X className="h-5 w-5 text-red-600" />
              <div>
                <p className="text-sm font-medium">Rejected Today</p>
                <p className="text-2xl font-bold text-red-600">
                  {moderationItems.filter(item =>
                    item.status === "rejected" &&
                    new Date(item.reviewedAt || "").toDateString() === new Date().toDateString()
                  ).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Moderation Queue */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="rejected">Rejected</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          {moderationItems.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No pending items to review</p>
              </CardContent>
            </Card>
          ) : (
            moderationItems.map((item) => {
              const spot = spots[item.contentId];
              if (!spot) return null;

              return (
                <Card key={item.id} className="border-yellow-200 bg-yellow-50/50">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2">
                        <Clock className="h-5 w-5 text-yellow-600" />
                        Pending Review
                      </CardTitle>
                      <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <SpotCard
                      spot={spot}
                      onViewDetails={() => window.open(`/spots/${spot.id}`, "_blank")}
                      compact={true}
                    />

                    <div className="flex gap-2 pt-4 border-t">
                      <Button
                        onClick={() => handleModeration(item.id, "approve")}
                        className="flex-1 bg-green-600 hover:bg-green-700"
                      >
                        <Check className="h-4 w-4 mr-2" />
                        Approve
                      </Button>
                      <Button
                        onClick={() => handleModeration(item.id, "reject", "Does not meet community guidelines")}
                        variant="destructive"
                        className="flex-1"
                      >
                        <X className="h-4 w-4 mr-2" />
                        Reject
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>

        <TabsContent value="approved" className="space-y-4">
          {moderationItems.map((item) => {
            const spot = spots[item.contentId];
            if (!spot) return null;

            return (
              <Card key={item.id} className="border-green-200 bg-green-50/50">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Check className="h-5 w-5 text-green-600" />
                      Approved
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      {item.moderator && (
                        <Badge variant="outline">
                          By {item.moderator.name}
                        </Badge>
                      )}
                      <Badge variant="secondary" className="bg-green-100 text-green-800">
                        {new Date(item.reviewedAt || item.updatedAt).toLocaleDateString()}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <SpotCard
                    spot={spot}
                    onViewDetails={() => window.open(`/spots/${spot.id}`, "_blank")}
                    compact={true}
                  />
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>

        <TabsContent value="rejected" className="space-y-4">
          {moderationItems.map((item) => {
            const spot = spots[item.contentId];
            if (!spot) return null;

            return (
              <Card key={item.id} className="border-red-200 bg-red-50/50">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <X className="h-5 w-5 text-red-600" />
                      Rejected
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      {item.moderator && (
                        <Badge variant="outline">
                          By {item.moderator.name}
                        </Badge>
                      )}
                      <Badge variant="secondary" className="bg-red-100 text-red-800">
                        {new Date(item.reviewedAt || item.updatedAt).toLocaleDateString()}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <SpotCard
                    spot={spot}
                    onViewDetails={() => window.open(`/spots/${spot.id}`, "_blank")}
                    compact={true}
                  />
                  {item.feedback && (
                    <div className="p-3 bg-red-100 rounded-lg">
                      <p className="text-sm text-red-800">
                        <strong>Rejection reason:</strong> {item.feedback}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>
      </Tabs>
    </div>
  );
}