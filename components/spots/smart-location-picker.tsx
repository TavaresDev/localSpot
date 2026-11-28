"use client";

import { useState, useCallback } from "react";
import { Map, AdvancedMarker, Pin } from "@vis.gl/react-google-maps";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Search, MapPin, Loader2, Navigation } from "lucide-react";
import { useUserLocation } from "@/lib/hooks/useUserLocation";
import { usePlacesSearchMutation } from "@/lib/hooks/queries/usePlacesSearch";
import { Business } from "@/lib/types/business";

interface SmartLocationPickerProps {
  isOpen: boolean;
  onClose: () => void;
  onLocationSelected: (location: {
    lat: number;
    lng: number;
    placeName?: string;
    placeData?: Business;
  }) => void;
}

export function SmartLocationPicker({
  isOpen,
  onClose,
  onLocationSelected,
}: SmartLocationPickerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocation, setSelectedLocation] = useState<{
    lat: number;
    lng: number;
    placeName?: string;
    placeData?: Business;
  } | null>(null);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>({
    lat: 37.7749, // Default to San Francisco
    lng: -122.4194,
  });

  const { location: userLocation, isLoading: locationLoading } = useUserLocation();
  const { search, results, loading: searchLoading } = usePlacesSearchMutation();

  // Note: Map component from @vis.gl/react-google-maps handles API loading automatically
  const isLoaded = true; // Always true since the Map component handles loading

  // Set initial map center to user location when available
  useState(() => {
    if (userLocation) {
      setMapCenter(userLocation);
    }
  });

  const handleSearch = useCallback(() => {
    if (searchQuery.trim()) {
      search({ query: searchQuery.trim() });
    }
  }, [searchQuery, search]);

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const handlePlaceSelect = (place: Business) => {
    const location = {
      lat: place.location?.lat || 0,
      lng: place.location?.lng || 0,
      placeName: place.name,
      placeData: place,
    };
    setSelectedLocation(location);
    setMapCenter({ lat: place.location?.lat || 0, lng: place.location?.lng || 0 });
  };

  const handleMapClick = (event: any) => {
    if (event.detail?.latLng) {
      const lat = event.detail.latLng.lat;
      const lng = event.detail.latLng.lng;
      setSelectedLocation({
        lat,
        lng,
        placeName: `Custom Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      });
    }
  };

  const handleCurrentLocation = () => {
    if (userLocation) {
      setSelectedLocation({
        lat: userLocation.lat,
        lng: userLocation.lng,
        placeName: "Current Location",
      });
      setMapCenter(userLocation);
    }
  };

  const handleConfirm = () => {
    if (selectedLocation) {
      onLocationSelected(selectedLocation);
    }
  };

  const handleClear = () => {
    setSearchQuery("");
    setSelectedLocation(null);
  };

  if (!isLoaded) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-2">Loading map...</span>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle>Choose Location</DialogTitle>
          <DialogDescription>
            Search for a place or click on the map to set your spot location
          </DialogDescription>
        </DialogHeader>

        <div className="p-6 space-y-4">
          {/* Search Section */}
          <Card>
            <CardContent className="p-4">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Search for places, streets, landmarks..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={handleKeyPress}
                    className="pl-10"
                    disabled={searchLoading}
                  />
                </div>
                <Button
                  onClick={handleSearch}
                  disabled={searchLoading || !searchQuery.trim()}
                  size="sm"
                >
                  {searchLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Search"
                  )}
                </Button>
                {userLocation && (
                  <Button
                    variant="outline"
                    onClick={handleCurrentLocation}
                    disabled={locationLoading}
                    size="sm"
                  >
                    <Navigation className="h-4 w-4 mr-1" />
                    Current
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Search Results */}
          {results.length > 0 && (
            <Card className="max-h-40 overflow-y-auto">
              <CardContent className="p-2">
                <div className="space-y-1">
                  {results.map((place) => (
                    <Button
                      key={place.id}
                      variant="ghost"
                      onClick={() => handlePlaceSelect(place)}
                      className="w-full justify-start h-auto p-3 text-left"
                    >
                      <div>
                        <div className="font-medium">{place.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {place.address}
                        </div>
                      </div>
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Map */}
          <div className="h-80 w-full rounded-lg overflow-hidden border">
            <Map
              defaultCenter={mapCenter}
              defaultZoom={15}
              onClick={handleMapClick}
              disableDefaultUI={false}
              zoomControl={true}
              streetViewControl={false}
              mapTypeControl={false}
              fullscreenControl={false}
              style={{ width: "100%", height: "100%" }}
            >
              {selectedLocation && (
                <AdvancedMarker
                  position={{ lat: selectedLocation.lat, lng: selectedLocation.lng }}
                >
                  <Pin background="#ea4335" borderColor="#ffffff" glyphColor="#ffffff" />
                </AdvancedMarker>
              )}
              {userLocation && !selectedLocation && (
                <AdvancedMarker position={userLocation}>
                  <Pin background="#4285F4" borderColor="#ffffff" glyphColor="#ffffff" scale={0.8} />
                </AdvancedMarker>
              )}
            </Map>
          </div>

          {/* Selected Location Display */}
          {selectedLocation && (
            <Card className="border-green-200 bg-green-50">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-2">
                    <MapPin className="h-5 w-5 text-green-600 mt-0.5" />
                    <div>
                      <div className="font-medium text-green-800">
                        {selectedLocation.placeName}
                      </div>
                      <div className="text-sm text-green-600">
                        {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleClear}
                  >
                    Clear
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end space-x-2 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={!selectedLocation}
            >
              Use This Location
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}