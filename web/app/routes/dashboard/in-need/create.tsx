import { useState } from "react";
import { redirect, useFetcher } from "react-router";
import type { Route } from "./+types/create";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { Label } from "~/components/ui/label";
import { Checkbox } from "~/components/ui/checkbox";
import { ChevronLeft, Upload } from "lucide-react";
import { getUserFromSession } from "~/utils/session.server";
import { getUser, createFosterPost } from "~/services/database.server";
import { adminStorage } from "~/config/firebase.server";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Create Post - Bramble" },
    { name: "description", content: "Create a new post" },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    throw redirect("/login");
  }

  const user = await getUser(sessionUser.uid);
  if (!user || !user.centerId) {
    throw redirect("/dashboard/in-need");
  }

  return {
    user: {
      id: user.id,
      centerId: user.centerId,
      centerName: user.centerName,
    },
  };
}

export async function action({ request }: Route.ActionArgs) {
  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    return { error: "Not authenticated" };
  }

  const user = await getUser(sessionUser.uid);
  if (!user || !user.centerId || !user.centerName) {
    return { error: "Center information not found" };
  }

  const formData = await request.formData();

  const animalName = (formData.get("animalName") as string)?.trim();
  const reporterName = (formData.get("reporterName") as string)?.trim();
  const phoneNumber = (formData.get("phoneNumber") as string)?.trim();
  const location = (formData.get("location") as string)?.trim();
  const notes = (formData.get("notes") as string)?.trim() || "";
  const hasMedicalNeed = formData.get("hasMedicalNeed") === "true";
  const transportNeeded = formData.get("transportNeeded") === "true";
  const transportDestination =
    (formData.get("transportDestination") as string)?.trim() || undefined;
  const transportDestinationAddress =
    (formData.get("transportDestinationAddress") as string)?.trim() ||
    undefined;
  const imageData = formData.get("imageData") as string;
  const imageName = formData.get("imageName") as string;
  const imageType = formData.get("imageType") as string;

  if (!animalName || !reporterName || !phoneNumber || !location || !imageData) {
    return { error: "Please fill in all required fields including an image" };
  }

  try {
    // Extract base64 data
    const base64Data = imageData.split(",")[1];
    const buffer = Buffer.from(base64Data, "base64");

    // Upload to Firebase Storage
    const storagePath = `fosterPosts/${user.centerId}/${Date.now()}_${imageName}`;
    const bucket = adminStorage.bucket();
    const file = bucket.file(storagePath);

    await file.save(buffer, {
      metadata: {
        contentType: imageType,
      },
    });

    // Make file publicly accessible
    await file.makePublic();

    // Get public URL
    const imageUrl = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;

    // Create the foster post - only include transport fields if they have values
    const postData: any = {
      centerId: user.centerId,
      centerName: user.centerName,
      userId: user.id,
      animalName,
      imageUrl,
      phoneNumber,
      reporterName,
      location,
      notes,
      hasMedicalNeed,
      transportNeeded,
      status: "active",
    };

    // Only add transport fields if they have actual values
    if (transportDestination) {
      postData.transportDestination = transportDestination;
    }
    if (transportDestinationAddress) {
      postData.transportDestinationAddress = transportDestinationAddress;
    }

    await createFosterPost(postData);

    throw redirect("/dashboard/in-need");
  } catch (error: any) {
    if (error instanceof Response) {
      throw error;
    }
    console.error("Error creating foster post:", error);
    return { error: error.message || "Failed to create foster post" };
  }
}

export default function CreateFosterPost({ loaderData }: Route.ComponentProps) {
  const fetcher = useFetcher();
  const [imagePreview, setImagePreview] = useState<string>("");
  const [imageData, setImageData] = useState<string>("");
  const [imageName, setImageName] = useState<string>("");
  const [imageType, setImageType] = useState<string>("");

  const [formData, setFormData] = useState({
    animalName: "",
    reporterName: "",
    phoneNumber: "",
    location: "",
    notes: "",
    hasMedicalNeed: false,
    transportNeeded: false,
    transportDestination: "",
    transportDestinationAddress: "",
  });

  const saving = fetcher.state !== "idle";

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageName(file.name);
      setImageType(file.type);
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setImagePreview(result);
        setImageData(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!imageData) {
      alert("Please select an image");
      return;
    }

    fetcher.submit(
      {
        ...formData,
        hasMedicalNeed: formData.hasMedicalNeed.toString(),
        transportNeeded: formData.transportNeeded.toString(),
        imageData,
        imageName,
        imageType,
      },
      { method: "post" },
    );
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-8">
      <div className="flex items-center justify-between">
        <a
          href="/dashboard/in-need"
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft className="h-5 w-5" />
          <span>Back to Animals in Need Board</span>
        </a>
      </div>

      <div className="border rounded-lg p-6 bg-card">
        <h1 className="text-2xl font-bold mb-6">Create Foster Post</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Animal Name */}
          <div>
            <Label htmlFor="animalName">Animal Name *</Label>
            <Input
              id="animalName"
              placeholder="e.g., Baby Squirrel, Injured Robin"
              value={formData.animalName}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, animalName: e.target.value }))
              }
              required
            />
          </div>

          {/* Image Upload */}
          <div>
            <Label htmlFor="image">Animal Photo *</Label>
            <div className="mt-2">
              {imagePreview ? (
                <div className="space-y-2">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full h-64 object-cover rounded-lg border"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setImagePreview("");
                      setImageData("");
                      setImageName("");
                      setImageType("");
                    }}
                  >
                    Remove Image
                  </Button>
                </div>
              ) : (
                <label
                  htmlFor="image"
                  className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                >
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <Upload className="h-10 w-10 text-muted-foreground mb-3" />
                    <p className="mb-2 text-sm text-muted-foreground">
                      <span className="font-semibold">Click to upload</span> or
                      drag and drop
                    </p>
                    <p className="text-xs text-muted-foreground">
                      PNG, JPG or WEBP (MAX. 5MB)
                    </p>
                  </div>
                  <input
                    id="image"
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleImageChange}
                  />
                </label>
              )}
            </div>
          </div>

          {/* Reporter Name */}
          <div>
            <Label htmlFor="reporterName">Reporter Name *</Label>
            <Input
              id="reporterName"
              placeholder="Name of person who found the animal"
              value={formData.reporterName}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  reporterName: e.target.value,
                }))
              }
              required
            />
          </div>

          {/* Phone Number */}
          <div>
            <Label htmlFor="phoneNumber">Phone Number *</Label>
            <Input
              id="phoneNumber"
              type="tel"
              placeholder="(555) 123-4567"
              value={formData.phoneNumber}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  phoneNumber: e.target.value,
                }))
              }
              required
            />
          </div>

          {/* Location */}
          <div>
            <Label htmlFor="location">Location *</Label>
            <Input
              id="location"
              placeholder="e.g., 123 Main St, City, State"
              value={formData.location}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, location: e.target.value }))
              }
              required
            />
          </div>

          {/* Notes */}
          <div>
            <Label htmlFor="notes">Additional Notes</Label>
            <Textarea
              id="notes"
              placeholder="Any additional information about the animal's condition, behavior, etc."
              value={formData.notes}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, notes: e.target.value }))
              }
              rows={4}
            />
          </div>

          {/* Medical Need Checkbox */}
          <div className="flex items-center gap-2">
            <Checkbox
              id="hasMedicalNeed"
              checked={formData.hasMedicalNeed}
              onCheckedChange={(checked) =>
                setFormData((prev) => ({
                  ...prev,
                  hasMedicalNeed: checked === true,
                }))
              }
            />
            <Label
              htmlFor="hasMedicalNeed"
              className="font-normal cursor-pointer"
            >
              Animal needs immediate medical attention
            </Label>
          </div>

          {/* Transport Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Checkbox
                id="transportNeeded"
                checked={formData.transportNeeded}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({
                    ...prev,
                    transportNeeded: checked === true,
                  }))
                }
              />
              <Label
                htmlFor="transportNeeded"
                className="font-normal cursor-pointer"
              >
                Transport needed
              </Label>
            </div>

            {formData.transportNeeded && (
              <div className="space-y-3 pl-6">
                <div>
                  <Label htmlFor="transportDestination">
                    Destination Name *
                  </Label>
                  <Input
                    id="transportDestination"
                    placeholder="e.g., City Wildlife Rehabilitation Center"
                    value={formData.transportDestination}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        transportDestination: e.target.value,
                      }))
                    }
                    required={formData.transportNeeded}
                  />
                </div>

                <div>
                  <Label htmlFor="transportDestinationAddress">
                    Full Address (optional)
                  </Label>
                  <Input
                    id="transportDestinationAddress"
                    placeholder="Full address for GPS navigation"
                    value={formData.transportDestinationAddress}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        transportDestinationAddress: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
            )}
          </div>

          {/* Submit Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => (window.location.href = "/dashboard/in-need")}
              disabled={saving}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="flex-1">
              {saving ? "Creating..." : "Create Post"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
