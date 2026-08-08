/**
 * Simple Object Tracker for Sheep Counting
 * Implements a basic centroid tracking algorithm with crossing detection
 */

class SheepTracker {
    constructor() {
        this.nextId = 1;
        this.trackedObjects = new Map();
        this.maxDisappeared = 15;
        this.maxDistance = 100;
        this.countedIds = new Set();
        this.totalCount = 0;
        this.linePosition = 0.5;
        this.trails = new Map();
        this.maxTrailLength = 20;
    }

    setLinePosition(position) {
        this.linePosition = position;
    }

    calculateCentroid(bbox) {
        const [x, y, width, height] = bbox;
        return {
            x: x + width / 2,
            y: y + height / 2
        };
    }

    euclideanDistance(p1, p2) {
        return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
    }

    update(detections, frameHeight) {
        const lineY = frameHeight * this.linePosition;
        const crossingEvents = [];

        if (detections.length === 0) {
            const toRemove = [];
            for (const [id, obj] of this.trackedObjects) {
                obj.disappeared++;
                if (obj.disappeared > this.maxDisappeared) {
                    toRemove.push(id);
                }
            }
            toRemove.forEach(id => {
                this.trackedObjects.delete(id);
                this.trails.delete(id);
            });
            return { tracked: this.trackedObjects, crossingEvents };
        }

        const inputCentroids = detections.map(d => ({
            centroid: this.calculateCentroid(d.bbox),
            bbox: d.bbox,
            confidence: d.score
        }));

        if (this.trackedObjects.size === 0) {
            for (const input of inputCentroids) {
                this.register(input);
            }
        } else {
            const objectIds = Array.from(this.trackedObjects.keys());
            const objectCentroids = objectIds.map(id => this.trackedObjects.get(id).centroid);

            const distances = [];
            for (let i = 0; i < objectCentroids.length; i++) {
                for (let j = 0; j < inputCentroids.length; j++) {
                    distances.push({
                        objectIndex: i,
                        inputIndex: j,
                        distance: this.euclideanDistance(objectCentroids[i], inputCentroids[j].centroid)
                    });
                }
            }

            distances.sort((a, b) => a.distance - b.distance);

            const usedObjects = new Set();
            const usedInputs = new Set();
            const assignments = [];

            for (const d of distances) {
                if (usedObjects.has(d.objectIndex) || usedInputs.has(d.inputIndex)) continue;
                if (d.distance > this.maxDistance) continue;

                usedObjects.add(d.objectIndex);
                usedInputs.add(d.inputIndex);
                assignments.push({
                    objectId: objectIds[d.objectIndex],
                    inputIndex: d.inputIndex
                });
            }

            for (const assignment of assignments) {
                const obj = this.trackedObjects.get(assignment.objectId);
                const input = inputCentroids[assignment.inputIndex];
                const previousY = obj.centroid.y;
                const currentY = input.centroid.y;

                obj.previousCentroid = { ...obj.centroid };
                obj.centroid = input.centroid;
                obj.bbox = input.bbox;
                obj.confidence = input.confidence;
                obj.disappeared = 0;

                if (!this.trails.has(assignment.objectId)) {
                    this.trails.set(assignment.objectId, []);
                }
                const trail = this.trails.get(assignment.objectId);
                trail.push({ ...input.centroid });
                if (trail.length > this.maxTrailLength) {
                    trail.shift();
                }

                if (!this.countedIds.has(assignment.objectId)) {
                    const crossedDown = previousY < lineY && currentY >= lineY;
                    const crossedUp = previousY > lineY && currentY <= lineY;

                    if (crossedDown || crossedUp) {
                        this.countedIds.add(assignment.objectId);
                        this.totalCount++;
                        crossingEvents.push({
                            id: assignment.objectId,
                            direction: crossedDown ? 'down' : 'up',
                            position: input.centroid
                        });
                    }
                }
            }

            for (let i = 0; i < objectIds.length; i++) {
                if (!usedObjects.has(i)) {
                    const obj = this.trackedObjects.get(objectIds[i]);
                    obj.disappeared++;
                    if (obj.disappeared > this.maxDisappeared) {
                        this.trackedObjects.delete(objectIds[i]);
                        this.trails.delete(objectIds[i]);
                    }
                }
            }

            for (let j = 0; j < inputCentroids.length; j++) {
                if (!usedInputs.has(j)) {
                    this.register(inputCentroids[j]);
                }
            }
        }

        return { tracked: this.trackedObjects, crossingEvents };
    }

    register(input) {
        const id = this.nextId++;
        this.trackedObjects.set(id, {
            centroid: input.centroid,
            previousCentroid: input.centroid,
            bbox: input.bbox,
            confidence: input.confidence,
            disappeared: 0,
            createdAt: Date.now()
        });
        this.trails.set(id, [{ ...input.centroid }]);
    }

    reset() {
        this.trackedObjects.clear();
        this.countedIds.clear();
        this.trails.clear();
        this.totalCount = 0;
        this.nextId = 1;
    }

    getTotalCount() {
        return this.totalCount;
    }

    getTrails() {
        return this.trails;
    }
}

window.SheepTracker = SheepTracker;
