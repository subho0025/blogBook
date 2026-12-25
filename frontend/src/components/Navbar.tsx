import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { BlogBookLogo } from "./BlogBookLogo";
import { Home, LogOut, Pen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { useMyProfile } from "@/hooks/useProfiles";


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

    const iconLinkClass =
    "flex size-11 shrink-0 items-center justify-center rounded-xl " +
    "transition-all duration-200 hover:bg-primary/10 " +
    "hover:text-primary active:scale-95";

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
            <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-3 sm:px-6 lg:px-8 lg:py-4">

                <Link to="/" aria-label="BlogBook Home"
                    className="flex min-w-0 shrink items-center max-w-32 sm:max-w-40 lg:max-w-48 [&_svg]:max-w-full [&_svg]:h-auto [&_img]:max-w-full [&_img]:h-auto"
                >
                    <BlogBookLogo />
                </Link>

                <div className="ml-auto flex min-w-0 max-w-full items-center gap-1 sm:gap-3 lg:gap-5">
                    {user ? (
                        <>
                            {/* Home link */}
                            <Link to="/" aria-label="Home" className={iconLinkClass}>
                                <Home className="size-5 sm:size-6" />
                            </Link>

                            {/* Write link */}
                            <Link to="/write" aria-label="Write a post" className={iconLinkClass}>
                                <Pen className="size-5 sm:size-6" />
                            </Link>

                            <div className="h-6 w-px shrink-0 bg-border sm:h-8" />

                            {/* Username */}
                            {profile.data ? (
                                <Link
                                    to={`/u/${encodeURIComponent(profile.data.username)}`}
                                    aria-label="My profile"
                                    className="flex items-center gap-2 rounded-full transition-colors hover:text-primary"
                                >
                                    {userInfo}
                                </Link>
                            ) : (
                                <div className="flex items-center gap-2">
                                    {userInfo}
                                </div>
                            )}

                            {/* Logout button */}
                            <Button type="button" variant="ghost" size="icon"
                                onClick={handleLogout} disabled={busy}
                                aria-label={busy ? "Logging out" : "Logout"}
                                className="size-11 shrink-0 rounded-xl text-muted-foreground transition-all duration-200 hover:bg-destructive/10 hover:text-destructive active:scale-95"
                            >
                                <LogOut className="size-5! sm:size-6!" />
                            </Button>
                        </>
                    ) : status ?? (
                        <>
                            {/* Login link */}
                            <Link to="/login"
                                className="whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition-colors hover:bg-accent sm:px-4"
                            >
                                Log in
                            </Link>

                            {/* Signup link */}
                            <Link to="/signup"
                                className="whitespace-nowrap rounded-xl bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 sm:px-4"
                            >
                                Sign Up
                            </Link>
                        </>
                    )}
                </div>

                {/* Logout error */}
                {error && user && (
                    <p className="basis-full rounded-lg bg-destructive/10 p-3 text-sm text-destructive" role="alert">
                        {error}
                    </p>
                )}
            </nav>
        </header>
    );

}