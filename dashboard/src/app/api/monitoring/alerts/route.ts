import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

interface Alert {
    id: string;
    type: 'error' | 'warning' | 'info' | 'critical';
    title: string;
    message: string;
    component: string;
    timestamp: number;
    resolved: boolean;
    severity: number;
    metadata?: any;
}

interface AlertRule {
    id: string;
    name: string;
    condition: string;
    threshold: number;
    enabled: boolean;
    component: string;
    alertType: 'error' | 'warning' | 'info' | 'critical';
}

// In-memory storage for alerts (in production, use a proper database)
const alertsStore = new Map<string, Alert>();
const alertRules = new Map<string, AlertRule>();
const alertHistory = new Map<string, Alert[]>();

// Initialize default alert rules
initializeDefaultAlertRules();

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);

        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const type = searchParams.get('type');
        const resolved = searchParams.get('resolved');
        const component = searchParams.get('component');

        let alerts = Array.from(alertsStore.values());

        // Apply filters
        if (type) {
            alerts = alerts.filter(alert => alert.type === type);
        }

        if (resolved !== null) {
            const isResolved = resolved === 'true';
            alerts = alerts.filter(alert => alert.resolved === isResolved);
        }

        if (component) {
            alerts = alerts.filter(alert => alert.component === component);
        }

        // Sort by timestamp (newest first)
        alerts.sort((a, b) => b.timestamp - a.timestamp);

        return NextResponse.json({
            alerts,
            total: alerts.length,
            unresolved: alerts.filter(a => !a.resolved).length
        });

    } catch (error) {
        console.error('Alert retrieval error:', error);
        return NextResponse.json(
            { error: 'Failed to retrieve alerts' },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);

        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const alertData = await request.json();

        if (!alertData.type || !alertData.title || !alertData.message || !alertData.component) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        const alert: Alert = {
            id: generateAlertId(),
            type: alertData.type,
            title: alertData.title,
            message: alertData.message,
            component: alertData.component,
            timestamp: Date.now(),
            resolved: false,
            severity: alertData.severity || getSeverityForType(alertData.type),
            metadata: alertData.metadata
        };

        alertsStore.set(alert.id, alert);

        // Add to history
        const componentHistory = alertHistory.get(alert.component) || [];
        componentHistory.push(alert);

        // Keep only last 100 alerts per component
        if (componentHistory.length > 100) {
            componentHistory.splice(0, componentHistory.length - 100);
        }

        alertHistory.set(alert.component, componentHistory);

        return NextResponse.json({
            success: true,
            alert: alert
        });

    } catch (error) {
        console.error('Alert creation error:', error);
        return NextResponse.json(
            { error: 'Failed to create alert' },
            { status: 500 }
        );
    }
}

export async function PUT(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);

        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const alertId = searchParams.get('id');
        const action = searchParams.get('action');

        if (!alertId) {
            return NextResponse.json({ error: 'Alert ID required' }, { status: 400 });
        }

        const alert = alertsStore.get(alertId);
        if (!alert) {
            return NextResponse.json({ error: 'Alert not found' }, { status: 404 });
        }

        if (action === 'resolve') {
            alert.resolved = true;
            alertsStore.set(alertId, alert);

            return NextResponse.json({
                success: true,
                message: 'Alert resolved',
                alert: alert
            });
        } else if (action === 'unresolve') {
            alert.resolved = false;
            alertsStore.set(alertId, alert);

            return NextResponse.json({
                success: true,
                message: 'Alert unresolved',
                alert: alert
            });
        }

        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });

    } catch (error) {
        console.error('Alert update error:', error);
        return NextResponse.json(
            { error: 'Failed to update alert' },
            { status: 500 }
        );
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);

        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const alertId = searchParams.get('id');

        if (!alertId) {
            return NextResponse.json({ error: 'Alert ID required' }, { status: 400 });
        }

        const deleted = alertsStore.delete(alertId);

        if (!deleted) {
            return NextResponse.json({ error: 'Alert not found' }, { status: 404 });
        }

        return NextResponse.json({
            success: true,
            message: 'Alert deleted'
        });

    } catch (error) {
        console.error('Alert deletion error:', error);
        return NextResponse.json(
            { error: 'Failed to delete alert' },
            { status: 500 }
        );
    }
}

function generateAlertId(): string {
    return `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function getSeverityForType(type: string): number {
    switch (type) {
        case 'critical': return 4;
        case 'error': return 3;
        case 'warning': return 2;
        case 'info': return 1;
        default: return 1;
    }
}

function initializeDefaultAlertRules() {
    const defaultRules: AlertRule[] = [
        {
            id: 'high_error_rate',
            name: 'High Error Rate',
            condition: 'error_rate > threshold',
            threshold: 0.05, // 5%
            enabled: true,
            component: 'ai_recommendations',
            alertType: 'error'
        },
        {
            id: 'slow_response_time',
            name: 'Slow Response Time',
            condition: 'avg_response_time > threshold',
            threshold: 2000, // 2 seconds
            enabled: true,
            component: 'ai_recommendations',
            alertType: 'warning'
        },
        {
            id: 'low_confidence_recommendations',
            name: 'Low Confidence Recommendations',
            condition: 'avg_confidence < threshold',
            threshold: 0.7, // 70%
            enabled: true,
            component: 'ai_recommendations',
            alertType: 'warning'
        },
        {
            id: 'database_connection_failure',
            name: 'Database Connection Failure',
            condition: 'db_connection_failures > threshold',
            threshold: 3,
            enabled: true,
            component: 'database',
            alertType: 'critical'
        },
        {
            id: 'cache_miss_rate',
            name: 'High Cache Miss Rate',
            condition: 'cache_miss_rate > threshold',
            threshold: 0.8, // 80%
            enabled: true,
            component: 'cache',
            alertType: 'warning'
        }
    ];

    defaultRules.forEach(rule => {
        alertRules.set(rule.id, rule);
    });
}