import { NextRequest, NextResponse } from "next/server";
import { validPassword, setSession } from "@/lib/auth";
export async function POST(req:NextRequest){const f=await req.formData(); if(!validPassword(String(f.get("password")||""))) return NextResponse.redirect(new URL("/?error=login",req.url)); await setSession(); return NextResponse.redirect(new URL("/",req.url));}