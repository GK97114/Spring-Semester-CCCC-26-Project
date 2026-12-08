CREATE TABLE IF NOT EXISTS outbox_events (
    id UUID PRIMARY KEY,
    type TEXT NOT NULL CHECK (type IN (
        'meal.created',
        'meal.updated',
        'meal.deleted'
    )),
    payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS outbox_events_pending_created_idx
    ON outbox_events (created_at, id)
    WHERE processed_at IS NULL;

CREATE TABLE IF NOT EXISTS processed_events (
    event_id UUID NOT NULL REFERENCES outbox_events(id) ON DELETE CASCADE,
    consumer TEXT NOT NULL,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (event_id, consumer)
);
