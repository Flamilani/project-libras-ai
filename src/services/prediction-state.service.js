export class PredictStateService {
    constructor() {
        this.subscribers = [];
        this.currentResult = null;
    }

    subscribe(callback) {
        this.subscribers.push(callback);
        if (this.currentResult) {
            callback(this.currentResult);
        }
        return () => {
            this.subscribers = this.subscribers.filter(s => s !== callback);
        };
    }

    set(result) {
        this.currentResult = result;
        this.subscribers.forEach(s => s(result));
    }
}
