CREATE TABLE IF NOT EXISTS public.shipment_crm (
    shipment_id TEXT PRIMARY KEY REFERENCES public.shipments(id) ON DELETE CASCADE,
    stage TEXT NOT NULL DEFAULT 'new',
    notes JSONB NOT NULL DEFAULT '[]'::jsonb,
    tasks JSONB NOT NULL DEFAULT '[]'::jsonb,
    activity JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.shipment_crm ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all operations for anon on shipment_crm" ON public.shipment_crm;
REVOKE ALL ON TABLE public.shipment_crm FROM anon, authenticated;
GRANT ALL ON TABLE public.shipment_crm TO service_role;
