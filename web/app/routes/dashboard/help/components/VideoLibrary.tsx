import { PlayCircle } from "lucide-react";

interface Video {
  id: string;
  title: string;
  description: string;
  youtubeId: string;
  duration?: string;
}

const videos: Video[] = [
  {
    id: "1",
    title: "Introduction to Bramble",
    description: "Get started with Bramble and learn about the key features available to wildlife rehabbers.",
    youtubeId: "BUOOKZ91gVk",
    duration: "5:23",
  },
  {
    id: "2",
    title: "Creating an Account",
    description: "Learn how to create an account as an individual rehabber, a rehab center, or a center volunteer.",
    youtubeId: "oySfaGq_Nrw",
  },
  {
    id: "3",
    title: "Animals in Care",
    description: "Learn more about our animals in care feature. We'll create an animal record together, create logs, and view personal and center animals.",
    youtubeId: "MB_WQ1GsTlI",
  },
  {
    id: "4",
    title: "Schedule",
    description: "Learn how to use the schedule feature to track feeding times, medication reminders, and care tasks for your animals.",
    youtubeId: "FJ-Fb9mHpS4",
  },
  {
    id: "5",
    title: "Foster Board",
    description: "Learn how to create and manage foster posts to coordinate animal care and transport with your network.",
    youtubeId: "uZATYF0VNX0",
  },
  {
    id: "6",
    title: "Admin Dashboard",
    description: "Learn how to manage your rehabilitation center's team, invitations, and settings from the admin dashboard.",
    youtubeId: "Calu0J9OSCA",
  },
  {
    id: "7",
    title: "Chat",
    description: "Learn how to use the chat feature to communicate with your team members at your rehabilitation center.",
    youtubeId: "SAdgWNrcAVA",
  },
  {
    id: "8",
    title: "Document Center",
    description: "Explore the document center to access care guides and resources for wildlife rehabilitation.",
    youtubeId: "ei7pt-YNqRM",
  },
];

export function VideoLibrary() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Video Tutorials</h2>
        <p className="text-sm text-muted-foreground">
          Watch step-by-step guides to help you get the most out of Bramble
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {videos.map((video) => (
          <a
            key={video.id}
            href={`https://youtu.be/${video.youtubeId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="group block bg-card border rounded-lg overflow-hidden hover:border-bramble-foreground transition-colors"
          >
            <div className="relative aspect-video bg-gray-100">
              <img
                src={`https://img.youtube.com/vi/${video.youtubeId}/hqdefault.jpg`}
                alt={video.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center group-hover:bg-black/50 transition-colors">
                <PlayCircle className="h-16 w-16 text-white" />
              </div>
              {video.duration && (
                <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded">
                  {video.duration}
                </div>
              )}
            </div>
            <div className="p-4">
              <h3 className="font-semibold mb-1 group-hover:text-bramble-foreground transition-colors">
                {video.title}
              </h3>
              <p className="text-sm text-muted-foreground line-clamp-2">
                {video.description}
              </p>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
