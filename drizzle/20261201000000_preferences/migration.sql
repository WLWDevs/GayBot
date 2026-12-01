CREATE TABLE preferences (
    scope TEXT NOT NULL CHECK (scope IN ('user', 'guild', 'pk-system')),
    id TEXT NOT NULL,
    data TEXT NOT NULL CHECK (json_valid(data)),
    PRIMARY KEY (scope, id)
);
