import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DesktopSpotForm } from "@/components/desktop/desktop-spot-form";
import SpotFormErrorBoundary from "@/components/error-boundaries/spot-form-error-boundary";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MapPin, Search } from "lucide-react";

export default async function SpotsPage() {
  const result = await auth.api.getSession({
    headers: await headers(),
  });

  if (!result?.session?.userId) {
    redirect("/sign-in");
  }

  return (
    <section className="flex flex-col items-start justify-start p-6 w-full">
      <div className="w-full max-w-4xl">
        <div className="flex flex-col items-start justify-center gap-4 mb-6">
          <h1 className="text-3xl font-semibold tracking-tight">
            Manage Spots
          </h1>
          <p className="text-muted-foreground">
            Create and manage longboarding spots in the community database.
          </p>
          
          {/* Navigation Options */}
          <div className="flex gap-2">
            <Button variant="default" className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Create Manual Spot
            </Button>
            <Link href="/dashboard/spots/create-from-places">
              <Button variant="outline" className="flex items-center gap-2">
                <Search className="h-4 w-4" />
                Create from Places
              </Button>
            </Link>
          </div>
        </div>
        
        <SpotFormErrorBoundary>
          <DesktopSpotForm />
        </SpotFormErrorBoundary>
      </div>
    </section>
  );
}