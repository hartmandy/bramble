import { useState } from "react";
import { redirect } from "react-router";
import type { Route } from "./+types/_index";
import { Button } from "~/components/ui/button";
import { EmptyState } from "~/components/ui/empty-state";
import { Plus, FileText } from "lucide-react";
import type { CenterDocument } from "~/types/database";
import { getUserFromSession } from "~/utils/session.server";
import {
  getUser,
  getCenterDocuments,
  createCenterDocument,
  deleteCenterDocument,
} from "~/services/database.server";
import { DocumentCard } from "./components/DocumentCard";
import { UploadDialog } from "./components/UploadDialog";
import { ViewDialog } from "./components/ViewDialog";
import { JuniperAdBanner } from "~/components/shared/JuniperAdBanner";
import { adminStorage } from "~/config/firebase.server";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Doc Center - Bramble" },
    { name: "description", content: "Access and manage center documents" },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    throw redirect("/login");
  }

  const user = await getUser(sessionUser.uid);
  if (!user) {
    throw redirect("/login");
  }

  if (!user.centerId) {
    return {
      documents: [],
      isAdmin: false,
      hasCenterAccess: false,
      userName: user.name || "Unknown",
    };
  }

  const documents = await getCenterDocuments(user.centerId);

  return {
    documents,
    isAdmin: user.role === "admin",
    hasCenterAccess: true,
    userName: user.name || "Unknown",
    userId: user.id,
    centerId: user.centerId,
  };
}

export async function action({ request }: Route.ActionArgs) {
  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    return { error: "Not authenticated" };
  }

  const user = await getUser(sessionUser.uid);
  if (!user || !user.centerId) {
    return { error: "User not found or no center access" };
  }

  const formData = await request.formData();
  const intent = formData.get("intent") as string;

  if (intent === "upload") {
    if (user.role !== "admin") {
      return { error: "Only admins can upload documents" };
    }

    const title = (formData.get("title") as string)?.trim();
    const fileName = formData.get("fileName") as string;
    const fileType = formData.get("fileType") as string;
    const fileSize = parseInt(formData.get("fileSize") as string);
    const fileData = formData.get("fileData") as string;

    if (!title || !fileName || !fileData) {
      return { error: "Missing required fields" };
    }

    try {
      // Extract base64 data
      const base64Data = fileData.split(",")[1];
      const buffer = Buffer.from(base64Data, "base64");

      // Generate random ID for uniqueness (matching mobile app pattern)
      const randomId = Math.random().toString(36).substring(2, 7);
      const timestamp = Date.now();

      // Upload to Firebase Storage (matching mobile app path: centers/{centerId}/documents/{timestamp}_{randomId}_{filename})
      const storagePath = `centers/${user.centerId}/documents/${timestamp}_${randomId}_${fileName}`;
      const bucketName =
        process.env.FIREBASE_STORAGE_BUCKET || process.env.VITE_STORAGE_BUCKET;
      const bucket = bucketName
        ? adminStorage.bucket(bucketName)
        : adminStorage.bucket();
      const file = bucket.file(storagePath);

      await file.save(buffer, {
        metadata: {
          contentType: fileType,
        },
      });

      // Make file publicly accessible
      await file.makePublic();

      // Get public URL
      const fileUrl = `https://storage.googleapis.com/${bucket.name}/${storagePath}`;

      // Determine file type
      const docFileType: "pdf" | "image" =
        fileType === "application/pdf" ? "pdf" : "image";

      // Create document record
      await createCenterDocument({
        centerId: user.centerId,
        title,
        fileName,
        fileUrl,
        fileType: docFileType,
        fileSize,
        uploadedBy: user.id,
        uploadedByName: user.name || "Unknown",
      });

      return { success: true };
    } catch (error: any) {
      console.error("Error uploading document:", error);
      return { error: error.message || "Failed to upload document" };
    }
  }

  if (intent === "delete") {
    if (user.role !== "admin") {
      return { error: "Only admins can delete documents" };
    }

    const documentId = formData.get("documentId") as string;

    try {
      await deleteCenterDocument(documentId);
      return { success: true };
    } catch (error: any) {
      console.error("Error deleting document:", error);
      return { error: error.message || "Failed to delete document" };
    }
  }

  return { error: "Invalid intent" };
}

export default function DocCenter({ loaderData }: Route.ComponentProps) {
  const { documents, isAdmin, hasCenterAccess } = loaderData;
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [viewingDocument, setViewingDocument] = useState<CenterDocument | null>(
    null,
  );

  if (!hasCenterAccess) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <FileText className="h-16 w-16 text-muted-foreground" />
        <h2 className="text-2xl font-bold">No Center Access</h2>
        <p className="text-muted-foreground text-center max-w-md">
          Only center users can access documents
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4 sm:space-y-0 sm:flex sm:items-center sm:justify-between">
        <h1 className="text-2xl sm:text-3xl font-bold">Center Documents</h1>
        {isAdmin && (
          <Button
            onClick={() => setIsUploadDialogOpen(true)}
            size="sm"
            className="sm:size-default"
          >
            <Plus className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Upload Document</span>
            <span className="sm:hidden">Upload</span>
          </Button>
        )}
      </div>

      {documents.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No Documents"
          description={
            isAdmin
              ? "Upload your first document to get started"
              : "No documents have been uploaded yet"
          }
          action={
            isAdmin
              ? {
                  label: "Upload Document",
                  onClick: () => setIsUploadDialogOpen(true),
                }
              : undefined
          }
        />
      ) : (
        <div className="grid gap-4">
          {documents.map((doc) => (
            <DocumentCard
              key={doc.id}
              document={doc}
              isAdmin={isAdmin}
              onView={setViewingDocument}
            />
          ))}
        </div>
      )}

      <JuniperAdBanner />

      <UploadDialog
        isOpen={isUploadDialogOpen}
        onOpenChange={setIsUploadDialogOpen}
      />

      <ViewDialog
        document={viewingDocument}
        onClose={() => setViewingDocument(null)}
      />
    </div>
  );
}
