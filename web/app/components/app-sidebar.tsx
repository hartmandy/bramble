import {
  LogOut,
} from "lucide-react";
import { Link, useLocation, useFetcher } from "react-router";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from "./ui/sidebar";
import { useAuth } from "../contexts/AuthContext";
import { NotificationBadge } from "./ui/notification-badge";

interface AppSidebarProps {
  upcomingEventsCount: number;
  unreadChatCount: number;
  newFosterPostsCount: number;
}

export function AppSidebar({
  upcomingEventsCount,
  unreadChatCount,
  newFosterPostsCount,
}: AppSidebarProps) {
  const location = useLocation();
  const fetcher = useFetcher();
  const { user, permissions, logout } = useAuth();
  const { state, isMobile } = useSidebar();

  const handleLogout = async () => {
    // Clear Firebase auth first
    await logout();
    // Then clear server-side session via form submission to profile action
    fetcher.submit(
      { intent: "logout" },
      { method: "POST", action: "/dashboard/profile" },
    );
  };

  const menuItems = [
    {
      title: "Animals in Care",
      url: "/dashboard",
      show: true,
      badgeCount: 0,
    },
    {
      title: "Reminders",
      url: "/dashboard/schedule",
      show: false,
      badgeCount: upcomingEventsCount,
    },
    // Center-only menu items — hidden for individual-only launch; uncomment to re-enable
    // {
    //   title: "Doc Center",
    //   url: "/dashboard/docs",
    //   show: !!user?.centerId,
    //   badgeCount: 0,
    // },
    // {
    //   title: "Animals In Need",
    //   url: "/dashboard/in-need",
    //   show: !!user?.centerId ||
    //         (user?.associatedCenterIds && user.associatedCenterIds.length > 0) ||
    //         user?.title?.includes("transport") ||
    //         user?.title?.includes("rehab"),
    //   badgeCount: newFosterPostsCount,
    // },
    // {
    //   title: "Chat",
    //   url: "/dashboard/chat",
    //   show: !!user?.centerId,
    //   badgeCount: unreadChatCount,
    // },
    {
      title: "Profile",
      url: "/dashboard/profile",
      show: true,
      badgeCount: 0,
    },
    // Help menu item — hidden until tutorial videos are updated; uncomment to re-enable
    // {
    //   title: "Help",
    //   url: "/dashboard/help",
    //   show: true,
    //   badgeCount: 0,
    // },
    // Center-only admin item — hidden for individual-only launch; uncomment to re-enable
    // {
    //   title: "Admin",
    //   url: "/dashboard/admin",
    //   show: permissions?.canManageUsers,
    //   badgeCount: 0,
    // },
  ];

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-4 py-2">
          <img src="/bramble.png" alt="Bramble" className="h-8 w-8" />
          {(state === "expanded" || isMobile) && (
            <span
              className="text-lg font-bold"
              style={{ fontFamily: "'Averia Serif Libre', serif" }}
            >
              Bramble
            </span>
          )}
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems
                .filter((item) => item.show)
                .map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={location.pathname === item.url}
                    >
                      <Link
                        to={item.url}
                        className="flex items-center justify-between w-full"
                      >
                        <span>{item.title}</span>
                        {item.badgeCount > 0 && (
                          <NotificationBadge count={item.badgeCount} />
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={handleLogout}>
              <LogOut />
              <span>Logout</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
