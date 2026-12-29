import { useState, type ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { BlogBookLogo } from "./BlogBookLogo";
import { Home, LogOut, Pen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { useMyProfile } from "@/hooks/useProfiles";
import { ThemeToggle } from "./ThemeToggle";


export interface NavbarProps{
    user?: {id: string, name: string};
    status: ReactNode;
    onLogout: () => void;
}

export function Navbar({user, status, onLogout} : NavbarProps){

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const profile = useMyProfile(user?.id);

    async function handleLogout(){
        if(busy) return;

        setError("");

        setBusy(true);

        try{
            const result = await authClient.signOut();

            if(result.error){
                setError("Could not logout. Please retry.");
                return;
            }

            onLogout();
        }catch{
            setError("Could not reach server. Please retry.");
        }finally{
            setBusy(false);
        }

    }

    const navClass =
    "flex h-11 min-w-11 items-center justify-center gap-2 rounded-xl " +
    "text-sm font-medium transition-colors hover:bg-primary/10 hover:text-primary " +
    "aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary " +
    "focus-visible:ring-2 focus-visible:ring-ring md:px-3";

    const userInfo = user && (
        <>
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary sm:size-10">
                {user.name.trim().charAt(0).toUpperCase() || "?"}
            </div>

            <span
                className="hidden max-w-32 truncate text-sm font-medium md:block lg:text-base"
                title={user.name}
            >
                {user.name}
            </span>
        </>
    );

    return (
        <header className="sticky top-0 z-50 border-b bg-background">
            <nav aria-label="Main"
                className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2 sm:px-6 sm:py-3 max-[360px]:flex-wrap">

                <Link to="/" aria-label="BlogBook Home"
                    className="flex min-h-11 min-w-0 w-32 items-center sm:w-40">
                    <BlogBookLogo className="block h-auto w-full text-foreground"/>
                </Link>

                <div className="flex shrink-0 items-center text-sm sm:gap-2 ml-auto">
                    {user ? (
                        <>
                            <NavLink to="/" end aria-label="Home" className={navClass}>
                                <Home className="size-5"/>
                                <span className="hidden md:inline">Home</span>
                            </NavLink>

                            <NavLink to="/write" aria-label="Write a post" className={navClass}>
                                <Pen className="size-5"/>
                                <span className="hidden md:inline">Write</span>
                            </NavLink>

                            <div className="mx-1 hidden h-6 w-px bg-border sm:block"/>

                            {profile.data ? (
                                <NavLink
                                    to={`/u/${encodeURIComponent(profile.data.username)}`}
                                    aria-label="My profile"
                                    className={navClass}
                                >
                                    {userInfo}
                                </NavLink>
                            ) : (
                                <div className="flex min-w-11 items-center justify-center gap-2 md:px-3">
                                    {userInfo}
                                </div>
                            )}

                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={handleLogout}
                                disabled={busy}
                                aria-label={busy ? "Logging out" : "Logout"}
                                className="size-11 rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            >
                                <LogOut className="size-5!"/>
                            </Button>
                        </>
                    ) : status ?? (
                        <>
                            <Link to="/login" className={navClass + " px-3"}>
                                Log in
                            </Link>

                            <Link to="/signup"
                                className="flex h-11 items-center rounded-xl bg-primary px-3 font-medium text-primary-foreground hover:bg-primary/90">
                                Sign up
                            </Link>
                        </>
                    )}

                    <ThemeToggle />
                </div>
                
            </nav>

            {error && user && (
                <p role="alert"
                    className="bg-destructive/10 px-4 py-2 text-center text-sm text-destructive">
                    {error}
                </p>
            )}
        </header>
    );

}