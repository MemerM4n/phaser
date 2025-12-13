const GAME_WIDTH = 800;
const GAME_HEIGHT = 600;
const WORLD_WIDTH = 4000; // Large world for camera to move around
const WORLD_HEIGHT = 2000;

class MainScene extends Phaser.Scene {
  constructor() {
    super("MainScene");
  }

  preload() {
    // Load background image
    this.load.image("background", "assets/backgrounds/backgroundEmpty.png");
    // Load ground tile
    this.load.image("ground", "assets/ground/terrain_stone_cloud_middle.png");
    // Load player sprites
    this.load.image("player", "assets/player/player.png");
    this.load.image("playerRight", "assets/player/player_12.png");
    this.load.image("playerLeft", "assets/player/player_15.png");
    // Load enemy sprite
    this.load.image("enemy", "../kenney_smoke-particles/PNG/Explosion/explosion04.png");
  }

  create() {
    // Set world bounds for camera movement
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    
    // Create tiled background that covers the entire world
    this.bg1 = this.add.tileSprite(0, 0, WORLD_WIDTH, WORLD_HEIGHT, "background");
    this.bg1.setOrigin(0, 0);
    this.bg1.setScrollFactor(0.5); // Parallax effect - background moves slower than camera

    // Create ground platform - make it span the entire world width
    const groundY = WORLD_HEIGHT - 200; // Position ground near bottom of world
    
    // Create visual ground tile sprite that spans the world
    this.groundVisual = this.add.tileSprite(0, groundY, WORLD_WIDTH, 150, "ground");
    this.groundVisual.setOrigin(0, 0);
    this.groundVisual.setScrollFactor(1); // Ground moves with camera
    
    // Create physics body for ground (static body that player can collide with)
    this.ground = this.physics.add.staticGroup();
    // Create a static sprite for the ground collision spanning the world
    const groundBody = this.add.rectangle(WORLD_WIDTH / 2, groundY + 100, WORLD_WIDTH, 200, 0x000000, 0);
    this.physics.add.existing(groundBody, true); // true = static body
    this.ground.add(groundBody);

    // Create player sprite with physics (start on the ground, centered in world)
    this.player = this.physics.add.sprite(WORLD_WIDTH / 2, groundY - 50, "playerRight");
    this.player.setCollideWorldBounds(true);
    this.player.setBounce(0.2); // Small bounce for landing
    this.playerLastDirection = "right"; // Track last movement direction
    
    // Track if player is on ground for jumping
    this.isOnGround = false;
    this.wasJumping = false; // Track if jump key was pressed last frame
    
    // Track if player is alive
    this.playerAlive = true;

    // Add collision between player and ground
    this.physics.add.collider(this.player, this.ground);

    // Create keyboard input
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys("W,S,A,D");

    // Set player movement speed
    this.playerSpeed = 350; // Increased to outrun enemy
    this.jumpSpeed = 550; // Jump velocity - increased to jump over enemy
    
    // Create enemy sprite that will chase the player
    // Start enemy at a position away from the player
    this.enemy = this.physics.add.sprite(WORLD_WIDTH / 2 - 200, groundY - 50, "enemy");
    this.enemy.setCollideWorldBounds(true);
    this.enemy.setScale(0.3); // Scale enemy smaller to prevent death lock
  
    
    // Enemy speed is half of player speed
    this.enemySpeed = this.playerSpeed / 2; // 100 pixels per second
    
    // Set camera to follow the player
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.setDeadzone(100, 100); // Camera only moves when player is 100px from center
    
    // Add collision detection between player and enemy
    this.physics.add.overlap(
      this.player,
      this.enemy,
      this.handlePlayerDeath,
      null,
      this
    );
  }
  
  handlePlayerDeath() {
    if (!this.playerAlive) return; // Prevent multiple death triggers
    
    this.playerAlive = false;
    
    // Stop player movement
    this.player.setVelocity(0, 0);
    this.player.setTint(0xff0000); // Make player red to show death
    
    // Stop enemy
    if (this.enemy) {
      this.enemy.setVelocity(0, 0);
    }
    
    // Show game over text
    const gameOverText = this.add.text(
      this.cameras.main.centerX,
      this.cameras.main.centerY - 50,
      "GAME OVER",
      {
        fontSize: "48px",
        color: "#ff0000",
        fontStyle: "bold",
      }
    );
    gameOverText.setScrollFactor(0); // Keep text on screen
    gameOverText.setOrigin(0.5);
    
    const restartText = this.add.text(
      this.cameras.main.centerX,
      this.cameras.main.centerY + 20,
      "Press R to Restart",
      {
        fontSize: "24px",
        color: "#ffffff",
      }
    );
    restartText.setScrollFactor(0); // Keep text on screen
    restartText.setOrigin(0.5);
    
    // Add restart key
    this.restartKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
  }

  update(time, delta) {
    // Handle restart
    if (this.restartKey && Phaser.Input.Keyboard.JustDown(this.restartKey)) {
      this.scene.restart();
      return;
    }
    
    // Don't update game logic if player is dead
    if (!this.playerAlive) {
      return;
    }
    
    // Update background parallax based on camera position
    this.bg1.tilePositionX = this.cameras.main.scrollX * 0.5;
    this.bg1.tilePositionY = this.cameras.main.scrollY * 0.5;
    
    // Update ground tile position to follow camera (ground is at fixed world Y position)
    this.groundVisual.tilePositionX = this.cameras.main.scrollX;

    // Check if player is touching the ground
    this.isOnGround = this.player.body.touching.down;

    // Handle horizontal movement with arrow keys or WASD
    if (this.cursors.left.isDown || this.wasd.A.isDown) {
      this.player.setVelocityX(-this.playerSpeed);
      // Change sprite to left-facing when moving left
      if (this.playerLastDirection !== "left") {
        this.player.setTexture("playerLeft");
        this.playerLastDirection = "left";
      }
    } else if (this.cursors.right.isDown || this.wasd.D.isDown) {
      this.player.setVelocityX(this.playerSpeed);
      // Change sprite to right-facing when moving right
      if (this.playerLastDirection !== "right") {
        this.player.setTexture("playerRight");
        this.playerLastDirection = "right";
      }
    } else {
      // No horizontal input - stop horizontal movement (but keep vertical velocity for gravity)
      this.player.setVelocityX(0);
    }

    // Handle jumping (only when on ground and key was just pressed)
    const jumpPressed = this.cursors.up.isDown || this.wasd.W.isDown;
    if (jumpPressed && this.isOnGround && !this.wasJumping) {
      this.player.setVelocityY(-this.jumpSpeed);
      this.wasJumping = true;
    }
    // Reset wasJumping when player lands (not on ground means in air, so reset when back on ground)
    if (!this.isOnGround) {
      this.wasJumping = true; // Keep true while in air
    } else if (!jumpPressed) {
      this.wasJumping = false; // Reset when on ground and key not pressed
    }
    
    // Enemy chasing logic - move enemy towards player at half speed
    if (this.enemy && this.player && this.playerAlive) {
      // Calculate direction from enemy to player
      const dx = this.player.x - this.enemy.x;
      const dy = this.player.y - this.enemy.y;
      
      // Calculate distance
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      // Only move if enemy is not already on top of player
      if (distance > 5) {
        // Normalize direction and apply speed
        const velocityX = (dx / distance) * this.enemySpeed;
        const velocityY = (dy / distance) * this.enemySpeed;
        
        this.enemy.setVelocity(velocityX, velocityY);
      } else {
        // Stop if very close to player
        this.enemy.setVelocity(0, 0);
      }
    }
  }
}

const config = {
  type: Phaser.AUTO,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  parent: "game-container",
  physics: {
    default: "arcade",
    arcade: {
      gravity: { y: 800 }, // Gravity pulling down
      debug: false,
    },
  },
  scene: MainScene,
};

new Phaser.Game(config);
