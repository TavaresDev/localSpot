"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Loader2, MapPin, Edit3 } from "lucide-react";
import { useSpotForm } from "@/lib/hooks/useSpotForm";
import { SPOT_TYPES, SPOT_DIFFICULTIES } from "@/lib/types/spots";
import { authClient } from "@/lib/auth-client";
import { Business } from "@/lib/types/business";
import { convertPlaceToSpotData } from "@/lib/utils/place-to-spot-converter";

interface QuickSpotFormProps {
  isOpen: boolean;
  onClose: () => void;
  location: {
    lat: number;
    lng: number;
    placeName?: string;
    placeData?: Business;
  };
  onSpotCreated?: (spotId: string) => void;
}

export function QuickSpotForm({
  isOpen,
  onClose,
  location,
  onSpotCreated,
}: QuickSpotFormProps) {
  const { data: session } = authClient.useSession();

  // Smart pre-population using place data converter
  const getInitialData = () => {
    if (location.placeData) {
      // Use intelligent conversion from place data
      const spotData = convertPlaceToSpotData(location.placeData);
      return {
        ...spotData,
        visibility: "public" as const, // Override for quick creation
      };
    } else {
      // Fallback for manual map clicks
      return {
        locationLat: location.lat,
        locationLng: location.lng,
        name: location.placeName || "",
        visibility: "public" as const,
        spotType: "cruising" as const, // Safe default
        difficulty: "beginner" as const, // Safe default
        description: "",
        safetyNotes: "",
      };
    }
  };
  
  const { 
    form, 
    isSubmitting, 
    error,
    handleSubmit 
  } = useSpotForm({
    initialData: getInitialData(),
    onSuccess: (data) => {
      onSpotCreated?.(data.id);
      onClose();
    },
    onError: (error) => {
      console.error("Failed to create spot:", error);
    },
    fieldConfig: {
      showRoutePoints: false,
      showAdvancedFields: false,
      showLocationHelpers: false,
    }
  });

  // Show login prompt if not authenticated
  if (!session?.user) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-sm mx-4">
          <DialogHeader>
            <DialogTitle>Login Required</DialogTitle>
            <DialogDescription>
              You need to be logged in to create spots
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex flex-col space-y-3 pt-4">
            <Button 
              onClick={() => authClient.signIn.social({ provider: "google" })}
              className="w-full h-12"
            >
              Sign in with Google
            </Button>
            <Button 
              variant="outline" 
              onClick={onClose}
              className="w-full h-10"
            >
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto mx-4">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit3 className="h-5 w-5" />
            Create Spot
          </DialogTitle>
          <DialogDescription>
            Add essential details for your longboarding spot
          </DialogDescription>
        </DialogHeader>

        {/* Location Display */}
        <div className="flex items-center space-x-2 text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
          <MapPin className="h-4 w-4" />
          <div>
            <div className="font-medium text-foreground">
              {location.placeName || "Selected Location"}
            </div>
            <div>
              {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-destructive/15 text-destructive p-3 rounded-md text-sm">
            {error}
          </div>
        )}

        <Form {...form}>
          <form onSubmit={handleSubmit()} className="space-y-6">
            {/* Essential Fields Only */}
            
            {/* 1. Spot Name */}
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base font-semibold">
                    Spot Name *
                  </FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="e.g., Golden Gate Hill, Downtown Cruise..." 
                      className="h-12 text-base"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* 2. Type & Difficulty (Side by Side) */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="spotType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-semibold">
                      Type *
                    </FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-12">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {SPOT_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {getSpotTypeDisplay(type)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="difficulty"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-semibold">
                      Difficulty *
                    </FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-12">
                          <SelectValue placeholder="Select level" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {SPOT_DIFFICULTIES.map((difficulty) => (
                          <SelectItem key={difficulty} value={difficulty}>
                            {getDifficultyDisplay(difficulty)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* 3. Description */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base font-semibold">
                    Description
                  </FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Describe what makes this spot special..."
                      className="min-h-[100px] text-base resize-none"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* 4. Safety Notes */}
            <FormField
              control={form.control}
              name="safetyNotes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base font-semibold">
                    Safety Notes
                  </FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Traffic warnings, hazards, best times to ride..."
                      className="min-h-[80px] text-base resize-none"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Action Buttons */}
            <div className="flex flex-col space-y-3 pt-4 border-t">
              <Button 
                type="submit" 
                disabled={isSubmitting}
                className="w-full h-12 text-lg"
              >
                {isSubmitting && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
                {isSubmitting ? 'Creating Spot...' : 'Create Spot'}
              </Button>
              <Button 
                type="button" 
                variant="outline" 
                onClick={onClose}
                className="w-full h-10"
                disabled={isSubmitting}
              >
                Cancel
              </Button>
            </div>

            {/* Enhancement Hint */}
            <div className="text-sm text-muted-foreground text-center pt-2 border-t">
              {location.placeData ? (
                <div className="space-y-1">
                  <div>✨ Pre-filled with smart suggestions from {location.placeData.name}</div>
                  <div>💡 You can add photos and more details after creation</div>
                </div>
              ) : (
                <div>💡 You can add photos and more details after creation</div>
              )}
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

// Helper functions for display formatting
function getSpotTypeDisplay(type: string): string {
  const displays: Record<string, string> = {
    downhill: "🏔️ Downhill",
    freeride: "🛣️ Freeride", 
    freestyle: "🛴 Freestyle",
    cruising: "🏞️ Cruising",
    dancing: "💃 Dancing",
    pumping: "⚡ Pumping",
  };
  return displays[type] || type;
}

function getDifficultyDisplay(difficulty: string): string {
  const displays: Record<string, string> = {
    beginner: "🟢 Beginner",
    intermediate: "🟡 Intermediate", 
    advanced: "🟠 Advanced",
    expert: "🔴 Expert",
  };
  return displays[difficulty] || difficulty;
}