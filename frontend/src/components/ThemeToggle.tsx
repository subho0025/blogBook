import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { setTheme } from "@/lib/theme";

function subscribe(callback: ()=>void){
    const observer = new MutationObserver(callback);

    observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"]
    });

    return ()=>observer.disconnect();
}

function getDarkMode(){
    return document.documentElement.classList.contains("dark");
}

export function ThemeToggle(){

    const dark = useSyncExternalStore(subscribe, getDarkMode);

    return (
        <button
            type="button"
            role="switch"
            aria-label="Dark mode"
            aria-checked={dark}
            onClick={()=>setTheme(dark ? "light" : "dark")}
            className="flex h-11 shrink-0 cursor-pointer items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
            <span className={`relative block h-8 w-14 rounded-full ring-1 ring-border motion-safe:transition-colors ${
                dark ? "bg-neutral-900" : "bg-sky-200"
            }`}>

                <span className={`absolute left-1 top-1 flex size-6 items-center justify-center rounded-full bg-white shadow-sm motion-safe:transition-transform duration-300 ${
                    dark
                        ? "translate-x-0 text-neutral-900"
                        : "translate-x-6 text-amber-500"
                }`}>
                    {dark
                        ? <Moon className="size-4"/>
                        : <Sun className="size-4"/>
                    }
                </span>

            </span>
        </button>
    );
}