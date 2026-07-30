using System.Collections.Concurrent;

namespace AiCompass.Api;

/// <summary>
/// Where audit entries go.
///
/// An interface rather than a concrete class because the in-memory
/// implementation below is the one thing in this project that would definitely
/// not survive contact with production. In a bank this is an append-only store
/// with retention — the audit trail is the artefact that outlives the people
/// involved, and a record you can quietly edit is not an audit trail.
/// </summary>
public interface IAuditSink
{
    Task WriteAsync(string correlationId, IReadOnlyList<AuditEntry> entries, CancellationToken ct = default);
    IReadOnlyList<AuditEntry> Read(string correlationId);
}

public sealed class InMemoryAuditSink : IAuditSink
{
    private readonly ConcurrentDictionary<string, List<AuditEntry>> _entries = new();
    private readonly ILogger<InMemoryAuditSink> _logger;

    public InMemoryAuditSink(ILogger<InMemoryAuditSink> logger) => _logger = logger;

    public Task WriteAsync(string correlationId, IReadOnlyList<AuditEntry> entries, CancellationToken ct = default)
    {
        _entries.AddOrUpdate(
            correlationId,
            _ => entries.ToList(),
            (_, existing) => { existing.AddRange(entries); return existing; });

        foreach (var entry in entries)
        {
            _logger.LogInformation(
                "Audit {CorrelationId} actor={Actor} action={Action} model={Model} promptVersion={PromptVersion} before={Before} after={After}",
                correlationId, entry.Actor, entry.Action, entry.Model, entry.PromptVersion, entry.Before, entry.After);
        }

        return Task.CompletedTask;
    }

    public IReadOnlyList<AuditEntry> Read(string correlationId) =>
        _entries.TryGetValue(correlationId, out var list) ? list.ToList() : Array.Empty<AuditEntry>();
}
