// MAD PLATFORMER - A Game That Hates You
// This game is designed to frustrate you in every possible way

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 300 },
            debug: false
        }
    },
    scene: [GameScene, GameOverScene, VictoryScene],
    render: {
        pixelArt: true,
        antialias: false
    }
};

const game = new Phaser.Game(config);

class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
        this.frustratedCount = 0;
        this.controlsInverted = false;
        this.gravityFlipped = false;
        this.platformShrinking = false;
        this.enemyDifficulty = 1;
        this.fakeVictory = false;
    }

    preload() {
        // Create simple graphics instead of loading images
    }

    create() {
        this.physics.world.setBounds(0, 0, 800, 600);
        
        // Create platforms
        this.platforms = this.physics.add.staticGroup();
        this.platforms.create(400, 568, null).setScale(2).refreshBody();
        this.platforms.create(600, 400, null);
        this.platforms.create(50, 250, null);
        this.platforms.create(750, 220, null);
        this.platforms.create(300, 320, null);
        
        // Style platforms
        this.platforms.children.entries.forEach(platform => {
            let graphics = this.make.graphics({ x: 0, y: 0, add: false });
            graphics.fillStyle(0x00ff00, 1);
            graphics.fillRect(0, 0, platform.width, platform.height);
            graphics.generateTexture('platform-texture', platform.width, platform.height);
            graphics.destroy();
        });

        // Create player
        this.player = this.physics.add.sprite(100, 450, null);
        this.player.setBounce(0.2);
        this.player.setCollideWorldBounds(true);
        this.player.setScale(1.5);
        
        // Draw player
        let playerGraphics = this.make.graphics({ x: 0, y: 0, add: false });
        playerGraphics.fillStyle(0xff0000, 1);
        playerGraphics.fillRect(0, 0, 16, 16);
        playerGraphics.generateTexture('player-texture', 16, 16);
        playerGraphics.destroy();
        this.player.setTexture('player-texture');

        // Create goal
        this.goal = this.physics.add.sprite(400, 100, null);
        this.goal.setScale(1.2);
        this.goal.body.setAllowGravity(false);
        
        // Draw goal
        let goalGraphics = this.make.graphics({ x: 0, y: 0, add: false });
        goalGraphics.fillStyle(0xffff00, 1);
        goalGraphics.fillRect(0, 0, 20, 20);
        goalGraphics.generateTexture('goal-texture', 20, 20);
        goalGraphics.destroy();
        this.goal.setTexture('goal-texture');

        // Create enemies
        this.enemies = this.physics.add.group();
        this.createEnemy(600, 300);
        this.createEnemy(200, 200);

        // Collisions
        this.physics.add.collider(this.player, this.platforms);
        this.physics.add.collider(this.enemies, this.platforms);
        this.physics.add.overlap(this.player, this.goal, this.reachGoal, null, this);
        this.physics.add.overlap(this.player, this.enemies, this.hitEnemy, null, this);

        // Input
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');

        // UI Text
        this.levelText = this.add.text(16, 16, 'Level: 1', { fontSize: '16px', fill: '#fff' });
        this.frustrateText = this.add.text(16, 40, 'Frustration: 0%', { fontSize: '16px', fill: '#fff' });

        // Timers for chaos
        this.time.addEvent({
            delay: 3000,
            callback: this.causeChaos,
            callbackScope: this,
            loop: true
        });

        this.time.addEvent({
            delay: 1000,
            callback: this.shrinkPlatforms,
            callbackScope: this,
            loop: true
        });

        this.time.addEvent({
            delay: 5000,
            callback: this.invertControls,
            callbackScope: this,
            loop: true
        });

        this.time.addEvent({
            delay: 7000,
            callback: this.randomFakeVictory,
            callbackScope: this,
            loop: false
        });
    }

    createEnemy(x, y) {
        let enemy = this.physics.add.sprite(x, y, null);
        enemy.setBounce(1);
        enemy.setVelocity(Phaser.Math.Between(-100, 100), 0);
        enemy.setCollideWorldBounds(true);
        enemy.setScale(1.2);

        // Draw enemy
        let enemyGraphics = this.make.graphics({ x: 0, y: 0, add: false });
        enemyGraphics.fillStyle(0xff00ff, 1);
        enemyGraphics.fillRect(0, 0, 16, 16);
        enemyGraphics.generateTexture('enemy-texture', 16, 16);
        enemyGraphics.destroy();
        enemy.setTexture('enemy-texture');

        this.enemies.add(enemy);
    }

    update() {
        // Player movement
        let moveLeft = this.cursors.left.isDown || this.wasd.A.isDown;
        let moveRight = this.cursors.right.isDown || this.wasd.D.isDown;
        let jump = this.cursors.space.isDown || this.wasd.W.isDown;

        // Invert controls if chaos activated
        if (this.controlsInverted) {
            [moveLeft, moveRight] = [moveRight, moveLeft];
        }

        if (moveLeft) {
            this.player.setVelocityX(-160);
        } else if (moveRight) {
            this.player.setVelocityX(160);
        } else {
            this.player.setVelocityX(0);
        }

        if (jump && this.player.body.touching.down) {
            this.player.setVelocityY(this.gravityFlipped ? 300 : -330);
        }

        // Enemy AI - gets harder as you progress
        this.enemies.children.entries.forEach(enemy => {
            if (Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y) < 200) {
                let direction = this.player.x > enemy.x ? 1 : -1;
                enemy.setVelocityX(direction * 100 * this.enemyDifficulty);
            }
        });

        // Update frustration meter
        this.frustrateText.setText(`Frustration: ${Math.min(this.frustratedCount * 10, 100)}%`);
    }

    causeChaos() {
        let chaos = Phaser.Math.Between(0, 4);
        
        switch(chaos) {
            case 0:
                // Flip gravity
                this.gravityFlipped = !this.gravityFlipped;
                this.physics.world.gravity.y = this.gravityFlipped ? -300 : 300;
                this.add.text(300, 50, '⚠️ GRAVITY REVERSED!', { fontSize: '20px', fill: '#ff0000' })
                    .setDepth(10)
                    .setOrigin(0.5);
                this.time.delayedCall(500, () => {}, [], this);
                this.frustratedCount++;
                break;
            case 1:
                // Screen shake
                this.cameras.main.shake(500);
                this.frustratedCount += 0.5;
                break;
            case 2:
                // Invert colors
                this.cameras.main.setTint(0x00ff00);
                this.time.delayedCall(2000, () => this.cameras.main.clearTint(), [], this);
                this.frustratedCount += 0.5;
                break;
            case 3:
                // Spawn extra enemy
                this.createEnemy(Phaser.Math.Between(100, 700), 100);
                this.frustratedCount += 2;
                break;
            case 4:
                // Random speed boost to player
                this.player.setVelocityY(-200);
                this.frustratedCount += 0.5;
                break;
        }
    }

    shrinkPlatforms() {
        if (!this.platformShrinking) return;
        
        this.platforms.children.entries.forEach(platform => {
            if (platform.scale > 0.3) {
                platform.setScale(platform.scale - 0.05);
                platform.refreshBody();
            }
        });
    }

    invertControls() {
        this.controlsInverted = !this.controlsInverted;
        let message = this.controlsInverted ? '⚡ CONTROLS INVERTED!' : '⚡ Controls normal again';
        this.add.text(400, 300, message, { fontSize: '24px', fill: '#ffff00' })
            .setDepth(10)
            .setOrigin(0.5)
            .setAlpha(0.8);
        this.time.delayedCall(1500, function(text) {
            text.destroy();
        }, [], this);
        this.frustratedCount += 1.5;
    }

    randomFakeVictory() {
        if (Math.random() > 0.7) {
            this.fakeVictory = true;
            this.add.text(400, 300, '🎉 YOU WIN! 🎉', { fontSize: '40px', fill: '#00ff00' })
                .setDepth(10)
                .setOrigin(0.5);
            this.time.delayedCall(2000, () => {
                this.fakeVictory = false;
                this.frustratedCount += 5;
            }, [], this);
        }
    }

    reachGoal() {
        if (!this.fakeVictory) {
            this.scene.start('VictoryScene');
        } else {
            this.frustratedCount += 3;
        }
    }

    hitEnemy() {
        this.player.setPosition(100, 450);
        this.player.setVelocity(0, 0);
        this.frustratedCount += 2;
        this.enemyDifficulty += 0.2;
    }
}

class GameOverScene extends Phaser.Scene {
    constructor() {
        super('GameOverScene');
    }

    create(data) {
        this.add.text(400, 300, 'GAME OVER', { fontSize: '48px', fill: '#ff0000' })
            .setOrigin(0.5);
        this.add.text(400, 380, 'Click to Restart', { fontSize: '24px', fill: '#fff' })
            .setOrigin(0.5)
            .setInteractive()
            .on('pointerdown', () => {
                this.scene.start('GameScene');
            });
    }
}

class VictoryScene extends Phaser.Scene {
    constructor() {
        super('VictoryScene');
    }

    create() {
        this.add.text(400, 250, '🎉 YOU ACTUALLY WON?! 🎉', { fontSize: '36px', fill: '#00ff00' })
            .setOrigin(0.5);
        this.add.text(400, 350, 'Congratulations, you survived the madness!', { fontSize: '20px', fill: '#ffff00' })
            .setOrigin(0.5);
        this.add.text(400, 420, 'Click to Play Again', { fontSize: '20px', fill: '#fff' })
            .setOrigin(0.5)
            .setInteractive()
            .on('pointerdown', () => {
                this.scene.start('GameScene');
            });
    }
}
