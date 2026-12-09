"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const usersDesc = await queryInterface.describeTable("Users");

    if (!usersDesc.fullName) {
      await queryInterface.addColumn("Users", "fullName", {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: "Пользователь CareerHub",
      });
    }
    if (!usersDesc.headline) {
      await queryInterface.addColumn("Users", "headline", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: "",
      });
    }
    if (!usersDesc.company) {
      await queryInterface.addColumn("Users", "company", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: "",
      });
    }
    if (!usersDesc.location) {
      await queryInterface.addColumn("Users", "location", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: "Минск, Беларусь",
      });
    }
    if (!usersDesc.bio) {
      await queryInterface.addColumn("Users", "bio", {
        type: Sequelize.TEXT,
        allowNull: true,
        defaultValue: "",
      });
    }

    const resumesDesc = await queryInterface.describeTable("Resumes");

    if (!resumesDesc.userId) {
      await queryInterface.addColumn("Resumes", "userId", {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: "Users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      });
    }
    if (!resumesDesc.experience) {
      await queryInterface.addColumn("Resumes", "experience", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: "",
      });
    }
    if (!resumesDesc.education) {
      await queryInterface.addColumn("Resumes", "education", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: "",
      });
    }
    if (!resumesDesc.about) {
      await queryInterface.addColumn("Resumes", "about", {
        type: Sequelize.TEXT,
        allowNull: true,
        defaultValue: "",
      });
    }
    if (!resumesDesc.salaryExpected) {
      await queryInterface.addColumn("Resumes", "salaryExpected", {
        type: Sequelize.INTEGER,
        allowNull: true,
      });
    }
    if (!resumesDesc.views) {
      await queryInterface.addColumn("Resumes", "views", {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      });
    }

    const tables = await queryInterface.showAllTables();
    if (!tables.includes("Connections")) {
      await queryInterface.createTable("Connections", {
        id: {
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
          type: Sequelize.INTEGER,
        },
        requesterId: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: {
            model: "Users",
            key: "id",
          },
          onUpdate: "CASCADE",
          onDelete: "CASCADE",
        },
        recipientId: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: {
            model: "Users",
            key: "id",
          },
          onUpdate: "CASCADE",
          onDelete: "CASCADE",
        },
        status: {
          type: Sequelize.STRING,
          allowNull: false,
          defaultValue: "pending",
        },
        createdAt: {
          allowNull: false,
          type: Sequelize.DATE,
        },
        updatedAt: {
          allowNull: false,
          type: Sequelize.DATE,
        },
      });

      await queryInterface.addIndex("Connections", ["requesterId", "recipientId"], {
        unique: true,
        name: "connections_requester_recipient_unique",
      });
    }
  },

  async down(queryInterface) {
    await queryInterface.dropTable("Connections");
  },
};

