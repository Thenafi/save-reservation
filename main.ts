
/// <reference lib="deno.ns" />
import { createClient } from "@supabase/supabase-js";
import "std/dotenv";

// Get Supabase credentials from environment
const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseKey = Deno.env.get("SUPABASE_KEY");

if (!supabaseUrl || !supabaseKey) {
    console.error("Missing SUPABASE_URL or SUPABASE_KEY environment variables");
    Deno.exit(1);
}

// Initialize Supabase client
const supabase = createClient(supabaseUrl, supabaseKey);

// Type definitions for the Hospitable webhook payload
interface HospitableMessageWebhook {
    id: string;
    data: {
        platform: string;
        platform_id: number;
        conversation_id: string;
        reservation_id: string | null;
        content_type: string;
        body: string;
        sender_type: string;
        sender: {
            first_name: string;
            full_name: string;
            locale: string;
        };
        created_at: string;
        source: string;
    };
    action: string;
    created: string;
    version: string;
}

async function handleWebhook(request: Request): Promise<Response> {
    // Only accept POST requests
    if (request.method !== "POST") {
        return new Response(JSON.stringify({ error: "Method not allowed" }), {
            status: 405,
            headers: { "Content-Type": "application/json" },
        });
    }

    try {
        const payload: HospitableMessageWebhook = await request.json();

        console.log("Received webhook:", JSON.stringify(payload, null, 2));

        // Check if this is a message.created action
        if (payload.action !== "message.created") {
            console.log("Ignoring non-message.created action:", payload.action);
            return new Response(JSON.stringify({ status: "ignored", reason: "not a message.created action" }), {
                status: 200,
                headers: { "Content-Type": "application/json" },
            });
        }

        const { conversation_id, reservation_id } = payload.data;

        // Skip if reservation_id is null or not present
        if (!reservation_id) {
            console.log("Skipping: reservation_id is null or not present");
            return new Response(JSON.stringify({ status: "skipped", reason: "reservation_id is null or not present" }), {
                status: 200,
                headers: { "Content-Type": "application/json" },
            });
        }

        // Check if this reservation+conversation pair already exists
        const { data: existingRecord, error: checkError } = await supabase
            .from("uuid_uuid")
            .select("*")
            .eq("reservation", reservation_id)
            .eq("conversation", conversation_id)
            .maybeSingle();

        if (checkError) {
            console.error("Supabase check error:", checkError);
            return new Response(JSON.stringify({ error: "Database check failed", details: checkError.message }), {
                status: 500,
                headers: { "Content-Type": "application/json" },
            });
        }

        // If record already exists, return success without inserting
        if (existingRecord) {
            console.log("Record already exists, skipping insert:", existingRecord);
            return new Response(JSON.stringify({
                status: "success",
                message: "record already exists",
                data: existingRecord
            }), {
                status: 200,
                headers: { "Content-Type": "application/json" },
            });
        }

        // Record doesn't exist, insert it
        const { data, error } = await supabase
            .from("uuid_uuid")
            .insert({
                reservation: reservation_id,
                conversation: conversation_id,
            })
            .select();

        if (error) {
            console.error("Supabase insert error:", error);
            return new Response(JSON.stringify({ error: "Database insert failed", details: error.message }), {
                status: 500,
                headers: { "Content-Type": "application/json" },
            });
        }

        console.log("Successfully saved new record:", data);
        return new Response(JSON.stringify({
            status: "success",
            message: "new record created",
            data
        }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
        });

    } catch (err) {
        console.error("Error processing webhook:", err);
        return new Response(JSON.stringify({ error: "Internal server error" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }
}

function handler(request: Request): Response | Promise<Response> {
    const url = new URL(request.url);

    // Health check endpoint
    if (url.pathname === "/health") {
        return new Response(JSON.stringify({ status: "ok" }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
        });
    }

    // Webhook endpoint
    if (url.pathname === "/webhook" || url.pathname === "/") {
        return handleWebhook(request);
    }

    return new Response(JSON.stringify({ error: "Not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
    });
}

const port = parseInt(Deno.env.get("PORT") || "8000");
console.log(`Server running on http://localhost:${port}`);
console.log("Webhook endpoint: POST /webhook or POST /");
console.log("Health check: GET /health");

Deno.serve({ port }, handler);
