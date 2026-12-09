"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Connection extends Model {
    static associate(models) {
      Connection.belongsTo(models.User, {
        foreignKey: "requesterId",
        as: "requester",
      });
      Connection.belongsTo(models.User, {
        foreignKey: "recipientId",
        as: "recipient",
      });
    }
  }

  Connection.init(
    {
      requesterId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      recipientId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "pending",
        validate: {
          isIn: [["pending", "accepted"]],
        },
      },
    },
    {
      sequelize,
      modelName: "Connection",
      tableName: "Connections",
    },
  );

  return Connection;
};
