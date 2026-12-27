import { useState, type SubmitEvent } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "react-router-dom";
import {Eye, EyeOff} from "lucide-react";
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
                setError(signup ? "Could not create your account. Recheck your details or try sign in."
                                : "SignIn failed. Check your email and password."
                );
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
        <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 py-12 text-foreground">
            <div className="mb-8 flex items-center gap-3">
                <h1 className="text-4xl font-bold tracking-tight">
                    <BlogBookLogo />
                </h1>
            </div>

            <Card className="w-full max-w-lg rounded-2xl shadow-xl">
                <CardContent className="p-6 sm:p-10">
                    <h1 className="mb-8 text-center text-3xl font-semibold tracking-tight">{title}</h1>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {signup && (
                            <label className="block space-y-2 text-base font-medium">
                                Name
                                <Input name="name" autoComplete="name" required className="h-12 text-base rounded-full" placeholder="  Enter your name" />
                            </label>
                        )}
                        <label className="block space-y-2 text-base font-medium">
                            Email
                            <Input name="email" type="email" autoComplete="email" required className="h-12 text-base rounded-full" placeholder="  you@email.com" />
                        </label>
                        <label className="block space-y-2 text-base font-medium">
                            Password
                            <div className="relative">
                                <Input name="password" type={showPassword ? "text" : "password"} 
                                placeholder="  Enter your password" required
                                minLength={signup ? 8 : undefined}
                                autoComplete={signup ? "new-password" : "current-password"}
                                className="h-12 pr-12 text-base rounded-full" />

                                <button type="button" className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" 
                                onClick={()=> setShowPassword(!showPassword)}
                                aria-label={showPassword ? "Hide Password" : "Show Password"}>
                                    {showPassword ? <EyeOff className="size-5" />
                                                  : <Eye className="size-5" /> }
                                </button>
                            </div>
                        </label>

                        {signup && <p className="text-sm text-muted-foreground">Use at least 8 characters</p>}
                        {error && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive" role="alert">{error}</p>}
                        {success && <p className="text-sm text-green-500" role="status">{success}</p>}

                        <Button type="submit" className="w-full h-12 text-base font-semibold" disabled={busy}>
                            {busy ? "please wait..." : title}
                        </Button>
                        <Link className="block text-center text-sm text-muted-foreground hover:text-foreground hover:underline"
                            to={signup ? "/login" : "/signup"} state={location.state} replace={!!location.state?.postId}>
                            {signup ? "Already have an account? SignIn" : "Create Account"}
                        </Link>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}