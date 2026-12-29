type Theme = "light" | "dark";

const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
let preference: Theme | null = null;

function applyTheme(){
    const dark = preference === "dark" ||
        (preference === null && systemTheme.matches);

    document.documentElement.classList.toggle("dark", dark);
}

export function initTheme(){
    try{
        const saved = localStorage.getItem("blogbook-theme");
        preference = saved === "light" || saved === "dark" ? saved : null;
    }catch(error){
        preference = null;
        console.warn("Could not read saved theme. Using system preference.", error);
    }

    applyTheme();
    systemTheme.addEventListener("change", applyTheme);
}

export function setTheme(theme: Theme){
    preference = theme;
    try{
        localStorage.setItem("blogbook-theme", theme);
    }catch(error){
        console.warn("Could not save theme preference.", error);
    }
    applyTheme();
}
