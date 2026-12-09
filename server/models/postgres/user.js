"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      User.hasMany(models.Resume, {
        foreignKey: "userId",
        as: "resumes",
        onDelete: "CASCADE",
      });
      User.hasMany(models.Connection, {
        foreignKey: "requesterId",
        as: "sentConnections",
        onDelete: "CASCADE",
      });
      User.hasMany(models.Connection, {
        foreignKey: "recipientId",
        as: "receivedConnections",
        onDelete: "CASCADE",
      });
    }

    toSafeJSON() {
      const { passwordHash, ...safe } = this.get({ plain: true });
      return safe;
    }
  }

  User.init(
    {
      email: {
        type: DataTypes.STRING,
        unique: true,
        allowNull: false,
        validate: { isEmail: true },
      },
      passwordHash: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      fullName: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "Пользователь CareerHub",
      },
      role: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "employee",
        validate: {
          isIn: [["employee", "employer", "admin"]],
        },
      },
      headline: {
        type: DataTypes.STRING,
        defaultValue: "",
      },
      company: {
        type: DataTypes.STRING,
        defaultValue: "",
      },
      location: {
        type: DataTypes.STRING,
        defaultValue: "Минск, Беларусь",
      },
      bio: {
        type: DataTypes.TEXT,
        defaultValue: "",
      },
    },
    {
      sequelize,
      modelName: "User",
      tableName: "Users",
    },
  );

  return User;
};
