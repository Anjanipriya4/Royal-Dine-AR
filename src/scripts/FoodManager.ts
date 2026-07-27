import { Behaviour, serializable } from "@needle-tools/engine";
import { Object3D } from "three";

export class FoodManager extends Behaviour {
    static instance: FoodManager;

    @serializable(Object3D)
    pizza?: Object3D;
    @serializable(Object3D)
    gulabJamun?: Object3D;
    @serializable(Object3D)
    alooParatha?: Object3D;
    @serializable(Object3D)
    eggCurry?: Object3D;
    @serializable(Object3D)
    burger?: Object3D;
    @serializable(Object3D)
    butterNaan?: Object3D;
    @serializable(Object3D)
    samosa?: Object3D;
    @serializable(Object3D)
    fishCurry?: Object3D;

    private pendingFood: string | null = null;
    private currentFood: string | null = null;
    private currentFoodObject: Object3D | null = null;
    private isReady: boolean = false;

    // Touch state
    private lastTouchX: number = 0;
    private lastTouchY: number = 0;
    private lastPinchDist: number = 0;
    private wasOneTouch: boolean = false;
    private wasTwoTouch: boolean = false;

    awake() {
        FoodManager.instance = this;
        (window as any).FoodManager = FoodManager;
        console.log("FoodManager awake");
    }

    start() {
        this.hideAll();
        this.isReady = true;

        if (this.pendingFood) {
            this.showFood(this.pendingFood);
            this.pendingFood = null;
        }

        this.context.renderer.xr.addEventListener("sessionstart", () => {
            console.log("AR session started");
            if (this.currentFood) {
                setTimeout(() => this.showFood(this.currentFood!), 500);
            }
        });

        // Use native touch events on document — works in AR too
        document.addEventListener("touchstart", this.onTouchStart.bind(this), { passive: false });
        document.addEventListener("touchmove", this.onTouchMove.bind(this), { passive: false });
        document.addEventListener("touchend", this.onTouchEnd.bind(this), { passive: false });
    }

    onTouchStart(e: TouchEvent) {
        if (!this.currentFoodObject) return;

        if (e.touches.length === 1) {
            this.lastTouchX = e.touches[0].clientX;
            this.lastTouchY = e.touches[0].clientY;
            this.wasOneTouch = true;
            this.wasTwoTouch = false;

        } else if (e.touches.length === 2) {
            this.lastPinchDist = this.getPinchDist(e);
            this.wasTwoTouch = true;
            this.wasOneTouch = false;
        }
    }

    onTouchMove(e: TouchEvent) {
        if (!this.currentFoodObject) return;
        e.preventDefault();

        if (e.touches.length === 1 && this.wasOneTouch) {
            // ONE FINGER - Rotate
            const dx = e.touches[0].clientX - this.lastTouchX;
            const dy = e.touches[0].clientY - this.lastTouchY;

            this.currentFoodObject.rotation.y += dx * 0.01;
            this.currentFoodObject.rotation.x += dy * 0.01;

            this.lastTouchX = e.touches[0].clientX;
            this.lastTouchY = e.touches[0].clientY;

        } else if (e.touches.length === 2 && this.wasTwoTouch) {
            // TWO FINGERS - Pinch scale
            const dist = this.getPinchDist(e);
            const scaleFactor = dist / this.lastPinchDist;
            const newScale = this.currentFoodObject.scale.x * scaleFactor;
            const clamped = Math.max(0.05, Math.min(10, newScale));
            this.currentFoodObject.scale.setScalar(clamped);
            this.lastPinchDist = dist;
        }
    }

    onTouchEnd(e: TouchEvent) {
        if (e.touches.length === 0) {
            this.wasOneTouch = false;
            this.wasTwoTouch = false;
        } else if (e.touches.length === 1) {
            // Went from 2 fingers to 1
            this.wasTwoTouch = false;
            this.wasOneTouch = true;
            this.lastTouchX = e.touches[0].clientX;
            this.lastTouchY = e.touches[0].clientY;
        }
    }

    getPinchDist(e: TouchEvent): number {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        return Math.sqrt(dx * dx + dy * dy);
    }

    showFood(foodName: string) {
        if (!this.isReady) {
            this.pendingFood = foodName;
            return;
        }

        console.log("showFood:", foodName);
        this.currentFood = foodName;
        this.hideAll();

        const foodMap: Record<string, Object3D | undefined> = {
            "Pizza": this.pizza,
            "GulabJamun": this.gulabJamun,
            "AlooParatha": this.alooParatha,
            "EggCurry": this.eggCurry,
            "Burger": this.burger,
            "ButterNaan": this.butterNaan,
            "Samosa": this.samosa,
            "FishCurry": this.fishCurry,
        };

        const food = foodMap[foodName];
        if (food) {
            this.setVisibleRecursive(food, true);
            this.currentFoodObject = food;
            console.log("Showing:", foodName);
        } else {
            console.warn("Not found:", foodName);
        }
    }

    hideAll() {
        const foods = [
            this.pizza, this.gulabJamun, this.alooParatha,
            this.eggCurry, this.burger, this.butterNaan,
            this.samosa, this.fishCurry
        ];
        foods.forEach(food => {
            if (food) this.setVisibleRecursive(food, false);
        });
        this.currentFoodObject = null;
    }

    setVisibleRecursive(obj: Object3D, visible: boolean) {
        obj.visible = visible;
        obj.traverse(child => { child.visible = visible; });
    }

    // Clean up listeners when destroyed
    onDestroy() {
        document.removeEventListener("touchstart", this.onTouchStart.bind(this));
        document.removeEventListener("touchmove", this.onTouchMove.bind(this));
        document.removeEventListener("touchend", this.onTouchEnd.bind(this));
    }
}

(window as any).showFood = (foodName: string) => {
    if (FoodManager.instance) {
        FoodManager.instance.showFood(foodName);
    }
};