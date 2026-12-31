CREATE UNIQUE INDEX IF NOT EXISTS idx_holds_active_confirmed_slot
ON holds (slot_id)
WHERE status IN ('active', 'confirmed');
