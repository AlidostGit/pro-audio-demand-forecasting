
'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  AreaChart,
  Cog,
  LayoutDashboard,
  ShieldCheck,
  User,
  Play,
  BarChart3,
  Package,
  Layers,
  LogOut,
  Building,
  ChevronRight,
  Warehouse,
} from 'lucide-react';

import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarTrigger,
  SidebarInset,
  useSidebar,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/logo';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useAuth } from '@/components/auth/auth-provider';

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', permission: 'dashboard.read' },
  { href: '/forecasting', icon: Play, label: 'Forecasting', permission: 'forecast.run' },
  // { href: '/results', icon: AreaChart, label: 'Results', permission: 'results.read' },
  { href: '/forecast-analysis', icon: ShieldCheck, label: 'Forecast Analysis', permission: 'qa.review' },
  { href: '/forecast-analysis/inventory-search', icon: Warehouse, label: 'Inventory Search', permission: 'qa.review' },
  // { href: '/qa', icon: ShieldCheck, label: 'QA Review (OLD)', permission: 'qa.review' },
  // { href: '/brand-analysis', icon: Building, label: 'Brand Analysis', permission: 'analysis.read' },
  // { href: '/model-analysis', icon: Layers, label: 'Model Analysis', permission: 'analysis.read' }, // HIDDEN: Needs dual forecast table update
  // { href: '/analysis', icon: Package, label: 'SKU Analysis', permission: 'analysis.read' },
];

function UserMenu() {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
  };

  if (!user) {
    return null;
  }

  const getUserInitials = (email: string) => {
    return email.split('@')[0].substring(0, 2).toUpperCase();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="w-full justify-start gap-2 px-2 text-left">
          <Avatar className="h-8 w-8">
            <AvatarImage src="https://placehold.co/100x100.png" alt="User" data-ai-hint="person face" />
            <AvatarFallback>{getUserInitials(user.email)}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col truncate">
            <span className="truncate font-medium">{user.role} User</span>
            <span className="truncate text-xs text-sidebar-foreground/70">
              {user.email}
            </span>
          </div>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">{user.role} User</p>
            <p className="text-xs leading-none text-muted-foreground">
              {user.email}
            </p>
            <p className="text-xs leading-none text-muted-foreground">
              Role: {user.role}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem>
          <Link href="/settings" className='flex items-center w-full'>
            <User className="mr-2 h-4 w-4" />
            <span>Profile</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem>
          <Link href="/settings" className='flex items-center w-full'>
            <Cog className="mr-2 h-4 w-4" />
            <span>Settings</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
          <LogOut className="mr-2 h-4 w-4" />
          <span>Log out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Nav() {
  const pathname = usePathname();
  const { hasPermission } = useAuth();
  
  // Filter navigation items based on user permissions
  const allowedNavItems = navItems.filter(item => hasPermission(item.permission));
  
  return (
    <SidebarMenu>
      {allowedNavItems.map((item) => {
        const isActive = pathname === item.href || (pathname.startsWith(item.href + '/') && item.href !== '/forecast-analysis');
        
        return (
          <SidebarMenuItem key={item.href}>
            <Link href={item.href}>
              <SidebarMenuButton
                isActive={isActive}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}

function Header() {
    return (
        <header className="flex h-14 items-center gap-4 border-b bg-sidebar text-sidebar-foreground px-4 lg:h-[60px] lg:px-6">
            <div className="flex items-center gap-4">
                <SidebarTrigger />
            </div>
            <div className="flex-1" />
            <div className="flex items-center justify-end gap-4">
               {/* UserMenu can go here if needed in the top right */}
            </div>
        </header>
    );
}


export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <Sidebar side="left" collapsible="icon" variant="sidebar">
        <SidebarHeader>
          <div className="flex items-center h-14 p-2 justify-center">
            <Logo className="h-10 w-40" />
          </div>
        </SidebarHeader>
        <SidebarContent>
          <Nav />
        </SidebarContent>
        <SidebarFooter>
          <div className="p-2">
            <UserMenu />
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="flex flex-col overflow-x-hidden">
        <Header />
        <main className="flex-1 overflow-auto p-4 md:p-5 lg:p-6 w-full">
            <div className="w-full max-w-full overflow-x-hidden">
              {children}
            </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
