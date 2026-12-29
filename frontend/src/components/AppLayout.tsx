import { Outlet } from "react-router-dom";
import { Navbar, type NavbarProps } from "./Navbar";

export function AppLayout(props : NavbarProps){

    return(
        <div className="min-h-dvh bg-background text-foreground">
            <Navbar {...props} />

            <div className="mx-auto w-full max-w-6xl">
                <Outlet />
            </div>
        </div>
    );
}