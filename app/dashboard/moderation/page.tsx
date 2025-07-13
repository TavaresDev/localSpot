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
  Shield,
  RefreshCw
} from "lucide-react";
import { SpotCard } from "@/components/spots/spot-card";
import { SpotWithUser } from "@/lib/types/spots";
import { toast } from "sonner";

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
  // Include the actual spot data
  spot?: SpotWithUser;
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
  const [moderationItems, setModerationItems] = useState<ModerationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("pending");
  const [refreshing, setRefreshing] = useState(false);

  const fetchModerationQueue = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/moderation?status=${activeTab}&contentType=spot&limit=50`);

      if (!response.ok) {
        throw new Error("Failed to fetch moderation queue");
      }

      const data: ModerationResponse = await response.json();
      setModerationItems(data.moderationQueue || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchModerationQueue();
    setRefreshing(false);
    toast.success("Moderation queue refreshed");
  };

  useEffect(() => {
    fetchModerationQueue();
  }, [fetchModerationQueue]);

  const handleModeration = async (itemId: string, action: "approve" | "reject", feedback?: string) => {
    try {
      const response = await fetch(`/api/moderation/${itemId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action,
          feedback: feedback || (action === "reject" ? "Does not meet community guidelines" : undefined),
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update moderation status");
      }

      toast.success(`Spot ${action === "approve" ? "approved" : "rejected"} successfully`);
      
      // Refresh the moderation queue
      await fetchModerationQueue();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "An error occurred");
    }
  };


  // Calculate stats
  const pendingCount = moderationItems.filter(item => item.status === "pending").length;
  const approvedToday = moderationItems.filter(item => 
    item.status === "approved" && 
    item.reviewedAt &&
    new Date(item.reviewedAt).toDateString() === new Date().toDateString()
  ).length;
  const rejectedToday = moderationItems.filter(item => 
    item.status === "rejected" && 
    item.reviewedAt &&
    new Date(item.reviewedAt).toDateString() === new Date().toDateString()
  ).length;

  if (loading && !refreshing) {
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Content Moderation</h1>
          <p className="text-muted-foreground mt-2">
            Review and approve community-submitted spots
          </p>
        </div>
        <Button 
          onClick={handleRefresh} 
          disabled={refreshing}
          variant="outline"
          size="sm"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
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
                  {activeTab === "pending" ? moderationItems.length : pendingCount}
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
                  {activeTab === "approved" ? moderationItems.length : approvedToday}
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
                  {activeTab === "rejected" ? moderationItems.length : rejectedToday}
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
              if (!item.spot) return (
                <div key={item.id} className="text-muted-foreground p-4">
                  Spot data not available for {item.contentType} {item.contentId}
                </div>
              );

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
                      spot={item.spot}
                      onViewDetails={() => window.open(`/spots/${item.spot!.id}`, "_blank")}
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
                        onClick={() => handleModeration(item.id, "reject")}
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
          {moderationItems.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Check className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No approved items found</p>
              </CardContent>
            </Card>
          ) : (
            moderationItems.map((item) => {
              if (!item.spot) return null;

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
                      spot={item.spot}
                      onViewDetails={() => window.open(`/spots/${item.spot!.id}`, "_blank")}
                      compact={true}
                    />
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>

        <TabsContent value="rejected" className="space-y-4">
          {moderationItems.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <X className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No rejected items found</p>
              </CardContent>
            </Card>
          ) : (
            moderationItems.map((item) => {
              if (!item.spot) return null;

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
                      spot={item.spot}
                      onViewDetails={() => window.open(`/spots/${item.spot!.id}`, "_blank")}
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
            })
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}