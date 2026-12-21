import { Outlet } from "react-router-dom";
import { Navbar, type NavbarProps } from "./Navbar";

export function AppLayout(props : NavbarProps){

    return(
        <div className="min-h-dvh bg-background text-foreground">
            <Navbar {...props} />

            <div className="max-w-6xl mx-auto px-6 py-8">
                <Outlet />
            </div>
        </div>
    );
}