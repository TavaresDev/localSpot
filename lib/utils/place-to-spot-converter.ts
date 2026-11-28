import { Business } from "@/lib/types/business";
import { SPOT_TYPES, SPOT_DIFFICULTIES } from "@/lib/types/spots";

/**
 * Converts Google Places business data to spot form data
 * with intelligent defaults based on business type
 */
export function convertPlaceToSpotData(place: Business): {
  name: string;
  description: string;
  locationLat: number;
  locationLng: number;
  spotType: typeof SPOT_TYPES[number];
  difficulty: typeof SPOT_DIFFICULTIES[number];
  bestTimes?: string;
  safetyNotes?: string;
} {
  // Extract business type and location info
  const businessType = place.businessType || "";
  const address = place.address || "";
  const vicinity = place.address || "";

  // Smart spot type detection based on business type and name
  const spotType = detectSpotType(place);
  const difficulty = detectDifficulty(place, spotType);

  // Generate intelligent description
  const description = generateDescription(place, spotType);

  // Generate safety notes and best times
  const safetyNotes = generateSafetyNotes(place, spotType);
  const bestTimes = generateBestTimes(place);

  return {
    name: place.name,
    description,
    locationLat: place.location?.lat || 0,
    locationLng: place.location?.lng || 0,
    spotType,
    difficulty,
    bestTimes,
    safetyNotes,
  };
}

function detectSpotType(place: Business): typeof SPOT_TYPES[number] {
  const name = place.name.toLowerCase();
  const businessType = (place.businessType || "").toLowerCase();
  const vicinity = (place.address || "").toLowerCase();

  // Check for downhill indicators
  if (name.includes("hill") || name.includes("mountain") || 
      vicinity.includes("hill") || vicinity.includes("mountain") ||
      businessType.includes("park") && (name.includes("summit") || name.includes("peak"))) {
    return "downhill";
  }

  // Check for park/recreational areas (good for cruising/freestyle)
  if (businessType.includes("park") || name.includes("park") || 
      name.includes("plaza") || name.includes("square")) {
    return "cruising";
  }

  // Check for waterfront/pier areas (good for cruising)
  if (name.includes("pier") || name.includes("waterfront") || 
      name.includes("boardwalk") || name.includes("marina")) {
    return "cruising";
  }

  // Check for university/campus areas (good for dancing/freestyle)
  if (name.includes("university") || name.includes("college") || 
      name.includes("campus") || businessType.includes("university")) {
    return "dancing";
  }

  // Check for shopping centers/plazas (often have good pavement)
  if (businessType.includes("shopping") || name.includes("mall") || 
      name.includes("center") || name.includes("plaza")) {
    return "flatland";
  }

  // Default to cruising for most urban areas
  return "cruising";
}

function detectDifficulty(place: Business, spotType: typeof SPOT_TYPES[number]): typeof SPOT_DIFFICULTIES[number] {
  const name = place.name.toLowerCase();
  const vicinity = (place.address || "").toLowerCase();

  // Downhill spots vary more in difficulty
  if (spotType === "downhill") {
    if (name.includes("steep") || name.includes("extreme") || 
        vicinity.includes("steep")) {
      return "expert";
    }
    if (name.includes("moderate") || name.includes("intermediate")) {
      return "intermediate";
    }
    return "advanced"; // Default for hills
  }

  // Parks and recreational areas are usually beginner-friendly
  if (spotType === "cruising" && 
      (name.includes("park") || name.includes("recreation"))) {
    return "beginner";
  }

  // Campus areas are usually good for intermediate riders
  if (spotType === "dancing" && 
      (name.includes("university") || name.includes("campus"))) {
    return "intermediate";
  }

  // Default based on spot type
  switch (spotType) {
    // case "downhill":
    //   return "advanced";
    case "freeride":
      return "intermediate";
    case "flatland":
      return "intermediate";
    case "cruising":
      return "beginner";
    case "dancing":
      return "intermediate";
    case "longDistance":
      return "beginner";
    case "bowl":
      return "intermediate";
    case "pumptrack":
      return "beginner";
    default:
      return "beginner";
  }
}

function generateDescription(place: Business, spotType: typeof SPOT_TYPES[number]): string {
  const address = place.address || "";
  const businessType = place.businessType || "";

  let description = `${getSpotTypeDescription(spotType)} spot`;
  
  if (address) {
    description += ` located near ${address}`;
  }

  // Add context based on business type
  if (businessType.includes("park")) {
    description += ". This park area offers good pavement and scenic surroundings";
  } else if (businessType.includes("university")) {
    description += ". Campus area with smooth pathways and open spaces";
  } else if (place.name.includes("hill") || place.name.includes("mountain")) {
    description += ". Hill area perfect for longboarding";
  } else {
    description += ". Urban area suitable for longboarding";
  }

  return description + ".";
}

function generateSafetyNotes(place: Business, spotType: typeof SPOT_TYPES[number]): string {
  const name = place.name.toLowerCase();
  const vicinity = (place.address || "").toLowerCase();
  
  let notes: string[] = [];

  // Traffic-related warnings
  if (vicinity.includes("street") || vicinity.includes("road") || vicinity.includes("avenue")) {
    notes.push("Watch for vehicle traffic");
  }

  // Pedestrian areas
  if (name.includes("park") || name.includes("plaza") || name.includes("campus")) {
    notes.push("Be mindful of pedestrians");
  }

  // Downhill specific warnings
  if (spotType === "downhill") {
    notes.push("Wear protective gear");
    notes.push("Check for obstacles before riding");
  }

  // Time-based warnings
  if (name.includes("university") || name.includes("school")) {
    notes.push("Avoid peak student hours");
  }

  // Weather considerations
  if (spotType === "downhill" || name.includes("hill")) {
    notes.push("Check weather conditions before riding");
  }

  return notes.length > 0 ? notes.join(". ") + "." : "Check local conditions and traffic before riding.";
}

function generateBestTimes(place: Business): string {
  const name = place.name.toLowerCase();
  const businessType = (place.businessType || "").toLowerCase();

  // University/school areas
  if (name.includes("university") || name.includes("school") || businessType.includes("university")) {
    return "Early mornings, evenings, and weekends when student traffic is low";
  }

  // Business districts
  if (businessType.includes("business") || name.includes("downtown") || name.includes("center")) {
    return "Weekends and early mornings before business hours";
  }

  // Parks
  if (businessType.includes("park") || name.includes("park")) {
    return "Early mornings and late afternoons for best conditions";
  }

  // Hills and scenic areas
  if (name.includes("hill") || name.includes("mountain") || name.includes("scenic")) {
    return "Early morning for calm conditions and good visibility";
  }

  // Default
  return "Early mornings and weekends for less crowded conditions";
}

function getSpotTypeDescription(spotType: typeof SPOT_TYPES[number]): string {
  const descriptions = {
    downhill: "High-speed downhill",
    freeride: "Technical freeride",
    flatland: "Flatland tricks",
    cruising: "Casual cruising",
    dancing: "Longboard dancing",
    longDistance: "Long distance",
    bowl: "Bowl riding",
    pumptrack: "Pumptrack",
  };
  return descriptions[spotType] || "Longboarding";
}