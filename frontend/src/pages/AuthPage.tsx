import { useState, type SubmitEvent } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "react-router-dom";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { BlogBookLogo } from "@/components/BlogBookLogo";

export function AuthPage({signup}: {signup: boolean}){

    const location = useLocation();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const title = signup ? "Create Account" : "Sign in";
    const [showPassword, setShowPassword] = useState(false);
    const [success, setSuccess] = useState("");

    async function handleSubmit(event: SubmitEvent<HTMLFormElement>){
        event.preventDefault();
        if(busy) return;

        setError("");
        setSuccess("");

        const data = new FormData(event.currentTarget);
        const name = String(data.get("name") ?? "").trim();
        const email = String(data.get("email") ?? "").trim();
        const password = String(data.get("password") ?? "");

        if(signup && !name) return setError("Enter your name");

        setBusy(true);
        setShowPassword(false);
        
        try{
            const result = signup ? await authClient.signUp.email({name, email, password})
                                  : await authClient.signIn.email({email, password});

            if(result.error){
                if(result.error.status === 429){
                    setError("Too many attempts. Wait a moment before trying again.");
                }else if(result.error.status >= 500){
                    setError("Authentication is temporarily unavailable. Please try again shortly.");
                }else{
                    setError(signup
                        ? "Could not create your account. Recheck your details or try signing in."
                        : "Sign in failed. Check your email and password."
                    );
                }
            }else{
                setSuccess(signup ? "Account created successfully."
                                  : "Signed in successfully."
                );
            }
        }catch{
            setError("Could not reach the server. Please retry.");
        }finally{
            setBusy(false);
        }
        
    }

    return(
        <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-3 py-6 text-foreground sm:px-6 sm:py-12">
            <Link to="/" aria-label="BlogBook Home" className="mb-6 rounded-lg focus-visible:ring-2 focus-visible:ring-ring sm:mb-8">
                <BlogBookLogo />
            </Link>

            <Card className="w-full max-w-md gap-0 rounded-2xl py-0 shadow-sm">
                <CardContent className="p-5 sm:p-8">
                    <h1 className="mb-6 text-center text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
                    <form onSubmit={handleSubmit} aria-busy={busy} className="space-y-5">
                        {signup && (
                            <label className="block space-y-2 text-base font-medium">
                                Name
                                <Input name="name" autoComplete="name" required disabled={busy}
                                    className="h-12 rounded-xl px-3 text-base" placeholder="Enter your name" />
                            </label>
                        )}
                        <label className="block space-y-2 text-base font-medium">
                            Email
                            <Input name="email" type="email" autoComplete="email" required disabled={busy}
                                autoCapitalize="none" spellCheck={false}
                                className="h-12 rounded-xl px-3 text-base" placeholder="you@email.com" />
                        </label>
                        <div className="space-y-2">
                            <label htmlFor="password" className="block text-base font-medium">
                                Password
                            </label>

                            <div className="relative">
                                <Input id="password" name="password" type={showPassword ? "text" : "password"}
                                    placeholder="Enter your password" required disabled={busy}
                                    minLength={signup ? 8 : undefined}
                                    autoComplete={signup ? "new-password" : "current-password"}
                                    aria-describedby={signup ? "password-hint" : undefined}
                                    className="h-12 rounded-xl pl-3 pr-12 text-base"/>

                                <button type="button" disabled={busy}
                                    className="absolute right-0.5 top-1/2 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                                    onClick={()=>setShowPassword(!showPassword)}
                                    aria-label={showPassword ? "Hide Password" : "Show Password"}
                                >
                                    {showPassword ? <EyeOff className="size-5"/> : <Eye className="size-5"/>}
                                </button>
                            </div>

                            {signup && (
                                <p id="password-hint" className="text-sm text-muted-foreground">
                                    Use at least 8 characters.
                                </p>
                            )}
                        </div>

                        {error && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive" role="alert">{error}</p>}
                        {success && <p className="text-sm text-green-500" role="status">{success}</p>}

                        <Button type="submit" className="h-12 w-full gap-2 rounded-xl text-base font-semibold" disabled={busy}>
                            {busy && <Loader2 className="size-4 motion-safe:animate-spin"/>}
                            {busy ? "Please wait..." : title}
                        </Button>
                        <Link className="block text-center text-sm text-muted-foreground hover:text-foreground hover:underline"
                            to={signup ? "/login" : "/signup"} state={location.state} replace={!!location.state?.postId}>
                            {signup ? "Already have an account? Sign in" : "Create Account"}
                        </Link>
                    </form>
                </CardContent>
            </Card>
        </main>
    );
}